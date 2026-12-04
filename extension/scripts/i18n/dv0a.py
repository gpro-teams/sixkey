# No build has the settings page's Sync section, nor the rail's item and line for it, whose label and "off" state are
# these two keys of base.py. Neither the section's own catalogs nor the keys of the ways into it in the full catalogs
# (first run's join, the Security section's box, the popup lock screen's line) have text in any fragment. "delete" and
# "retry", which the settings page used only in the section, are not placed in its core (budget.py): they stay the
# popup's.
REMOVE = ["syncLabel", "syncOff"]
