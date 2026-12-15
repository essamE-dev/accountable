import sys

from backend.app.core.config import SettingsError, db_path
from backend.app.seed.run import reset_to_sample_data

try:
    data = reset_to_sample_data()
except SettingsError as error:
    sys.exit(str(error))
stage_changes = sum(1 for a in data.activities if a["type"] == "stage_change")
print(
    f"Sample data loaded into {db_path()}: {len(data.organizations)} organizations, "
    f"{len(data.contacts)} contacts, {len(data.deals)} deals, "
    f"{len(data.activities) - stage_changes} activities and {stage_changes} stage changes."
)
