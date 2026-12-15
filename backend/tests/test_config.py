import traceback

import pytest

from backend.app.core import config
from backend.app.core.config import SettingsError
from backend.app.main import create_app

SECRET = "hunter2-do-not-print"
TEAM = {
    "DATABASE_URL": f"postgresql://postgres.abc:{SECRET}@pooler.example.com:5432/postgres",
    "SUPABASE_URL": "https://abc.supabase.co/",
    "SUPABASE_PUBLISHABLE_KEY": "sb_publishable_test",
}


@pytest.fixture
def team_mode(monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_MODE")
    for name, value in TEAM.items():
        monkeypatch.setenv(name, value)


def test_local_mode_ignores_the_supabase_settings(monkeypatch, tmp_path):
    for name, value in TEAM.items():
        monkeypatch.setenv(name, value)
    settings = config.load()
    assert settings.local is True
    assert settings.database.get_backend_name() == "sqlite"
    assert settings.database.database == str((tmp_path / "test.db").resolve())
    assert settings.supabase_url == settings.publishable_key == ""


@pytest.mark.parametrize("mode", [None, "", "Local", "production"])
def test_anything_but_local_means_supabase(team_mode, monkeypatch, mode):
    if mode is not None:
        monkeypatch.setenv("ACCOUNTABLE_MODE", mode)
    settings = config.load()
    assert settings.local is False
    assert settings.database.drivername == "postgresql+psycopg"
    assert settings.database.host == "pooler.example.com"
    assert settings.supabase_url == "https://abc.supabase.co"
    assert settings.publishable_key == "sb_publishable_test"


def test_local_mode_is_refused_on_render(monkeypatch):
    monkeypatch.setenv("RENDER", "true")
    with pytest.raises(SettingsError, match="Render"):
        create_app()


@pytest.mark.parametrize("missing", TEAM)
def test_a_missing_setting_stops_the_app_and_is_named(team_mode, monkeypatch, missing):
    monkeypatch.setenv(missing, "  ")
    with pytest.raises(SettingsError) as error:
        create_app()
    message = str(error.value)
    assert missing in message
    assert not any(name in message for name in TEAM if name != missing)
    printed = "".join(traceback.format_exception(error.value))
    assert not any(value in printed for value in TEAM.values())
    assert SECRET not in printed


@pytest.mark.parametrize("url", [f"not a url {SECRET}", f"mysql://me:{SECRET}@example.com/db"])
def test_a_database_url_that_is_not_postgres_is_named_without_its_value(
    team_mode, monkeypatch, url
):
    monkeypatch.setenv("DATABASE_URL", url)
    with pytest.raises(SettingsError, match="DATABASE_URL") as error:
        config.load()
    assert SECRET not in "".join(traceback.format_exception(error.value))


def test_the_database_connection_is_encrypted_unless_the_address_says_otherwise(
    team_mode, monkeypatch
):
    assert config.load().database.query["sslmode"] == "require"
    monkeypatch.setenv("DATABASE_URL", "postgres://me@localhost/test?sslmode=disable")
    assert config.load().database.query["sslmode"] == "disable"


def test_settings_do_not_show_the_password_when_printed(team_mode):
    assert SECRET not in repr(config.load())
