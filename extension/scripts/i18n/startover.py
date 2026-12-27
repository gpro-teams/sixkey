# Neither the master password nor the recovery key: the way on from the lock screens' recovery key
# (src/popup/screens/Locked.tsx, src/options/Reset.tsx) to the settings page's box that erases the vault and begins again
# (src/options/Misc.tsx StartOver).
EN = {
    "lockNoKey": "No recovery key either? Start over",
    "startOverLocked": "Only if you have neither the master password nor the recovery key. All accounts in Sixkey on this computer are erased, and a new, empty vault takes their place. If Sixkey still opens on another computer, export a backup there first.",
    "startOverQuick": "Your PIN or Touch ID / Windows Hello still opens Sixkey. Try that first.",
    "startOverKeep": "Save the old data to a file",
    "startOverKeepNote": "If you remember the master password later, this file brings the accounts back.",
}
ZH = {
    "lockNoKey": "恢复密钥也没有？清空并重新开始",
    "startOverLocked": "主密码和恢复密钥都没有时才用。这台电脑上 Sixkey 里的账户会全部清除，换成一个新的空保险库。如果别的电脑上还能打开 Sixkey，先在那里导出一份备份。",
    "startOverQuick": "PIN 或 Touch ID / Windows Hello 还能打开 Sixkey，先用它们试试。",
    "startOverKeep": "把旧数据存成文件",
    "startOverKeepNote": "以后想起主密码，用这个文件就能找回这些账户。",
}
PARTS = {
    "misc": ["startOverLocked", "startOverQuick", "startOverKeep", "startOverKeepNote"],
    "unlock": ["lockNoKey"],
}
