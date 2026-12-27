# TOTP autofill: per-site grants. The offer's body says what turning a site on does (a click in the code box fills it) and
# that Chrome asks only the first time. The quoted Chrome phrase is Chrome's own permission line (verified
# in Chromium 156's locale files, en and zh_CN).
#   EN / ZH            Settings › Security › Autofill (src/options/Misc.tsx Autofill: the misc part; its title is also the
#                      link under the Security group's title, src/options/App.tsx: the core part).
#   AUTOFILL_EN / _ZH  the Fill card's offer (lazy, src/popup/main/Fill.tsx). "$1" is the site's host.
EN = {
    "afsTitle": "Autofill",
    "afsLead": "Sites where Sixkey fills your code when you click the code box.",
    "afsNone": "No sites yet. After you fill a code on a site, Sixkey offers to do it automatically there.",
    "afsOn": "On",
    "afsOff": "Turned off in Chrome",
    "afsAgain": "Turn on again",
    "afsRemove": "Remove",
    "afsChrome": "Chrome keeps this list of sites in its own settings, unencrypted. Remove also gives back Chrome's access to that site; Chrome remembers that you allowed it once, so turning it on again does not ask again.",
    "afsOld": "Automatic filling needs Chrome 140 or later.",
}
ZH = {
    "afsTitle": "自动填写",
    "afsLead": "在这些网站上，点一下验证码框，Sixkey 就会填好。",
    "afsNone": "还没有网站。在网站上填入一次验证码后，Sixkey 会问你要不要在那里自动填。",
    "afsOn": "已开启",
    "afsOff": "已在 Chrome 中关闭",
    "afsAgain": "重新开启",
    "afsRemove": "移除",
    "afsChrome": "Chrome 会把这些网站的列表以未加密的形式保存在它自己的设置中。移除时也会交还 Chrome 对该网站的访问权限；Chrome 会记得你曾经允许过，所以再次开启时不会再询问。",
    "afsOld": "自动填入需要 Chrome 140 或更高版本。",
}
PARTS = {
    "core": ["afsTitle"],
    "misc": ["afsLead", "afsNone", "afsOff", "afsAgain", "afsRemove", "afsChrome", "afsOld"],
}
AUTOFILL_EN = {
    "afSiteAsk": "Fill codes automatically on $1?",
    "afSiteBody": "Next time, click the code box and Sixkey fills it. The first time, Chrome asks whether Sixkey may \"read and change your data on $1\".",
    "afSiteYes": "Turn on for $1",
    "afSiteNo": "Not now",
    "afSiteOn": "Codes now fill automatically on $1.",
}
AUTOFILL_ZH = {
    "afSiteAsk": "在 $1 上自动填入验证码？",
    "afSiteBody": "下次点一下验证码框，Sixkey 就会填好。第一次开启时，Chrome 会问你是否允许 Sixkey“读取和更改您在 $1 上的数据”。",
    "afSiteYes": "在 $1 上开启",
    "afSiteNo": "暂不",
    "afSiteOn": "已在 $1 上开启自动填入。",
}
