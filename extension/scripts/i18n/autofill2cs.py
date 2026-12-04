# TOTP autofill: the content script, without in-page UI.
#   EN / ZH  keys of the full catalogs, for Chrome: the toolbar tooltip the service worker sets on a tab whose code box the
#            user clicked or typed in, on a site they turned on (src/platform/content-channel.ts showCanFill; chrome.i18n).
#            "$1" is the Fill shortcut as the user set it (chrome://extensions/shortcuts).
EN = {
    "afCanFill": "Sixkey can fill the code here: press $1",
    "afCanFillOpen": "Sixkey can fill the code here: open Sixkey",
}
ZH = {
    "afCanFill": "Sixkey 可以在这里填入验证码：按 $1",
    "afCanFillOpen": "Sixkey 可以在这里填入验证码：打开 Sixkey",
}
