$path = "c:\Users\Samsung\Desktop\diary\script.js"
$content = [System.IO.File]::ReadAllText($path)

# 1. Update switchDiaryTheme
$content = $content.Replace('window.switchDiaryTheme = (theme) => {', 'window.switchDiaryTheme = (theme) => { if (window.diaryEditorState) window.diaryEditorState.design = theme;')

# 2. Update setDiaryWeather
$content = $content.Replace('window.setDiaryWeather = (weather, btn) => {', 'window.setDiaryWeather = (weather, btn) => { if (window.diaryEditorState) window.diaryEditorState.weather = weather;')

# 3. Update Edit button triggers (using single quotes and specific patterns)
$content = $content.Replace("openModal('diary', `${item.id}`)", "window.viewDiaryEntry(`${item.id}`, 0, null, true)")
# In JS it might be ${item.id} (no backticks inside)
$content = $content.Replace('openModal(''diary'', ${item.id})', 'window.viewDiaryEntry(${item.id}, 0, null, true)')

# 4. Update New Entry buttons
$content = $content.Replace('openModal(''diary'')', 'window.viewDiaryEntry(null, 0, null, true)')

[System.IO.File]::WriteAllText($path, $content)
