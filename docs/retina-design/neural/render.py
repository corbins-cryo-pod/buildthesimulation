"""Encode 75 exact frames of the saved trial. Requires Playwright and FFmpeg."""
import argparse, base64, contextlib, functools, http.server, json, os, pathlib, subprocess, threading
from playwright.sync_api import sync_playwright

class Local(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        if self.path=='/':
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.end_headers()
            self.wfile.write(b'<!doctype html><html><body><canvas></canvas></body></html>')
        else:super().do_GET()

def render(web,ids,browser):
    handler=functools.partial(Local,directory=web)
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as pw:
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        b=pw.chromium.launch(headless=True,executable_path=browser,args=['--disable-gpu','--disable-dev-shm-usage'])
        page=b.new_page()
        page.goto('http://127.0.0.1:'+str(server.server_port))
        page.evaluate("""async ()=>{
            window.m=await import('./movie.js')
            window.index=await m.loadFilm()
            window.canvas=document.querySelector('canvas')
            window.draw=async f=>{
                m.renderFrame(canvas,window.run,f)
                return canvas.toDataURL('image/png').split(',')[1]
            }
        }""")
        for item in ids:
            page.evaluate('async id=>{window.run=await m.loadCase(index,id)}',item)
            destination=web/(item+'-approach.mp4')
            tmp=web/(item+'-encode.mp4')
            cmd=['ffmpeg','-loglevel','error','-threads','1','-f','image2pipe','-framerate','25','-vcodec','png','-i','pipe:0',
                 '-filter_threads','1','-an','-vcodec','libx264','-pix_fmt','yuv420p','-preset','fast','-threads','1',
                 '-crf','18','-movflags','+faststart','-y',str(tmp)]
            with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
                for f in range(75):
                    pic=base64.b64decode(page.evaluate('f=>window.draw(f)',f))
                    proc.stdin.write(pic)
            if proc.returncode:raise ArithmeticError('Encoder failed')
            info=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries',
                    'stream=codec_name,width,height,nb_frames,duration','-of','json',str(tmp)]))['streams'][0]
            assert info['codec_name']=='h264' and int(info['nb_frames'])==75 and float(info['duration'])==3.
            assert (info['width'],info['height'])==(1280,720)
            assert tmp.stat().st_size<2_000_000
            tmp.replace(destination)
            print(item,info,destination.stat().st_size,flush=True)
        b.close()
        server.shutdown()

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--web',type=pathlib.Path,default=pathlib.Path(__file__).resolve().parent/'web')
    p.add_argument('--browser')
    p.add_argument('--ids',nargs='+')
    args=p.parse_args()
    ids=args.ids or [d['id'] for d in json.loads((args.web/'film.json').read_text())['movies']]
    render(args.web,ids,args.browser)
