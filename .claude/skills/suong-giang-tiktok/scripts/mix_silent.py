# Video KHÔNG lời đọc: cảnh .webm + chữ phụ đề theo thời gian + nhạc nền tổng hợp bằng ffmpeg + thẻ kết.
# Dùng khi hết credit ElevenLabs hoặc muốn kiểu "xem kết quả trên màn hình".
# Chạy trong thư mục chứa <mã>.webm :  python3 mix_silent.py t1 t2   (bỏ trống = tất cả)
import subprocess,os,sys
FB='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
HERE=os.path.dirname(os.path.abspath(__file__))
# mã: (tên file, giây bắt đầu cắt, độ dài phần thân, [(t0,t1,chữ)], nốt nhạc gốc Hz)
S={
 't1':('1-bao-nhieu-linh-ha-mot-voi',1.8,31,[(0.3,3.4,'Bao nhiêu lính giáo\nhạ được một con voi?')],196),
 't2':('2-thay-lang-co-dang-luyen',1.8,17,[(0.2,3.2,'Thầy lang có\nđáng luyện không?')],220),
 't3':('3-cung-thu-tren-doi',1.8,17,[(0.2,3.2,'Cung thủ lên đồi\ncó mạnh hơn không?')],196),
 't4':('4-mot-hay-ba-choi-canh',1.8,17,[(0.2,3.2,'Một hay ba\nchòi canh?')],247),
 't5':('5-len-doi-co-manh-hon',1.8,15,[(0.2,3.2,'Lên đời có\nmạnh hơn thật không?')],220),
 't6':('6-hoang-hon-ven-song',1.5,17,[(0.3,5.5,'Hoàng hôn\nở làng ven sông'),(5.8,11,'Khói bếp lên,\nthuyền về bến.'),(11.3,16.5,'Một ngày nữa\nlại trôi qua.')],175),
 't7':('7-mot-ngay-cua-dan-lang',1.5,14.5,[(0.3,3.6,'Một ngày của dân làng\ntrôi nhanh thế nào?')],196),
 't8':('8-ba-meo-xay-lang',1.8,15.5,[(0.2,3.5,'Mẹo xây làng nhanh'),(3.6,6.9,'1. Xây nhà trước\nđể có thêm dân'),(7.0,10.1,'2. Trồng ruộng\nđừng quên lương'),(10.2,13.3,'3. Luyện quân sau\nkhi đủ dân'),(13.4,15.3,'Bạn làm thứ tự nào?')],220),
 't9':('9-mua-roi-tren-lang',1.5,17,[(0.3,5.5,'Mưa rơi trên làng'),(5.8,11,'Nghe thôi\ncũng thấy yên.'),(11.3,16.5,'Bạn thích\nnghe mưa không?')],175),
 't10':('10-hai-tuong-dau-mot-voi',1.8,15,[(0.2,3.2,'Hai tướng quân\nđấu một voi chiến')],196),
}
def music(f,dur):
    notes=[392,440,523,587,659,587,523,440]
    sel='0'
    for i in range(len(notes)-1,-1,-1):
        sel=f"if(eq(mod(floor(t/0.5),8),{i}),{notes[i]},{sel})"
    pad=f"(0.09*sin(2*PI*{f}*t)+0.07*sin(2*PI*{f*1.5}*t)+0.05*sin(2*PI*{f*2}*t))*(0.75+0.25*sin(2*PI*0.2*t))"
    pl=f"0.16*(sin(2*PI*({sel})*t)+0.3*sin(4*PI*({sel})*t))*exp(-5*mod(t,0.5))"
    return f"aevalsrc='{pad}+{pl}':s=44100:d={dur:.2f},lowpass=f=3200,afade=t=in:d=0.8,afade=t=out:st={dur-1.2:.2f}:d=1.2,volume=0.7,alimiter=limit=0.7:level=0"
for k in (sys.argv[1:] or list(S)):
    nm,ss,body,caps,f=S[k]
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(ss),'-t',str(body),'-i',f'{k}.webm','-vf','fps=30,scale=1080:1920:flags=lanczos,setsar=1,fade=t=in:st=0:d=0.2','-an','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','body.mp4'],check=True)
    subprocess.run(['ffmpeg','-v','error','-y','-loop','1','-t','2.8','-i',os.path.join(HERE,'..','assets','end_card.png'),'-vf','fps=30,format=yuv420p,fade=t=in:st=0:d=0.3','-c:v','libx264','-crf','17','endc.mp4'],check=True)
    open('l.txt','w').write("file 'body.mp4'\nfile 'endc.mp4'\n");subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','l.txt','-c','copy','b.mp4'],check=True)
    tot=body+2.8;dt=[]
    for i,(a,b,txt) in enumerate(caps):
        tf=f'st{i}.txt';open(tf,'w').write(txt)
        dt.append(f"drawtext=fontfile={FB}:textfile={tf}:fontsize=62:line_spacing=12:fontcolor=white:borderw=6:bordercolor=black@0.85:x=(w-text_w)/2:y=170:enable='between(t,{a},{b})'")
    os.makedirs('final',exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i','b.mp4','-f','lavfi','-i',music(f,tot),'-filter_complex',f"[0:v]{','.join(dt)}[vout]",'-map','[vout]','-map','1:a','-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',f'final/{nm}.mp4'],check=True)
    print(k,nm,round(tot,1))
