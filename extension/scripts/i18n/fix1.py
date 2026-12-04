# On a computer that found the backup in Chrome Sync, the restore is offered first, and the other way says what it
# makes: a second, separate vault.
EN = {"welcomeStartAlone": "Don't restore: make a separate vault"}
ZH = {"welcomeStartAlone": "不恢复，新建一个独立的保险库"}

# Restored with the recovery key, a copy keeps its master password, so one vault has the same password on each computer,
# unless the person sets a new one (for a forgotten password).
CSB_EN = {
    "csKeepPasswordLine": "Opened with your recovery key. Keep using the same master password as on your other computers, or set a new one if you've forgotten it.",
    "csKeepPassword": "Keep the same master password",
    "csOrNewPassword": "Or set a new master password",
}
CSB_ZH = {
    "csKeepPasswordLine": "已用恢复密钥打开。可以继续用和其他电脑一样的主密码；忘了主密码的话，再设一个新的。",
    "csKeepPassword": "继续用原来的主密码",
    "csOrNewPassword": "或者设置新的主密码",
}

# Resetting the master password with the recovery key keeps the recovery key, and the page says so; there is no new
# key's screen to note.
OVERRIDE_EN = {
    "resetLead": "Set a new master password with your recovery key. The recovery key stays the same and keeps working.",
}
OVERRIDE_ZH = {
    "resetLead": "用恢复密钥设置新的主密码。恢复密钥不变，继续有效。",
}
REMOVE = ["resetCodeNote"]
