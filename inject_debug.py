import re

try:
    with open('index.html', 'r', encoding='utf-8') as f:
        content = f.read()

    js_injection = """
    <div id="debug-log"></div>
    <script>
    (function() {
        const log = document.createElement('div');
        log.id = 'debug-log';
        log.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:300px; overflow:auto; z-index:99999; background:rgba(0,0,0,0.8); color:white; font-size:14px; font-family:monospace; pointer-events:none; padding:10px; box-sizing:border-box;';
        document.body.prepend(log);

        window.onerror = function(msg, url, line, col, error) {
            const div = document.createElement('div');
            div.style.cssText = 'color:#ff5555; padding:4px; border-bottom:1px solid #555;';
            div.textContent = `[Global Error] ${msg} (${url}:${line})`;
            log.appendChild(div);
        };

        const originalConsoleError = console.error;
        console.error = function(...args) {
            const div = document.createElement('div');
            div.style.cssText = 'color:#ff5555; padding:4px; border-bottom:1px solid #555;';
            div.textContent = `[Console Error] ${args.join(' ')}`;
            log.appendChild(div);
            originalConsoleError.apply(console, args);
        };
    })();
    </script>
    """

    if "<body" in content:
        content = re.sub(r'(<body[^>]*>)', r'\1' + js_injection, content, count=1)
    else:
        content = "<body>" + js_injection + content

    with open('debug_index.html', 'w', encoding='utf-8') as f:
        f.write(content)
        print("Created debug_index.html with error catching script.")

except Exception as e:
    print(f"Error: {e}")
