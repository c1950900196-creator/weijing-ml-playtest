#!/usr/bin/env python3
"""开发用的静态服务器：和 python3 -m http.server 一样，只是告诉浏览器别缓存。
不加这一条，浏览器会按"上次修改时间"自己猜一个缓存期，改完代码刷新页面有时拿到的还是旧文件。
用法：python3 serve.py [端口=5173]"""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

class NoCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def log_message(self, *a):
        pass

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
    ThreadingHTTPServer(('127.0.0.1', port), NoCache).serve_forever()
