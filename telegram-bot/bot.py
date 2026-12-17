import os, json, logging, requests
from dotenv import load_dotenv
from telegram import Update
from telegram.ext import Application, CommandHandler, MessageHandler, filters, ContextTypes
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request

load_dotenv()
logging.basicConfig(level=logging.INFO)
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
YOUTUBE_CLIENT_SECRETS = os.getenv("YOUTUBE_CLIENT_SECRETS_FILE", "client_secrets.json")
YOUTUBE_TOKEN_FILE = os.getenv("YOUTUBE_TOKEN_FILE", "token.json")
TIKTOK_ACCESS_TOKEN = os.getenv("TIKTOK_ACCESS_TOKEN")
YOUTUBE_SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]

def get_youtube_service():
    creds = None
    if os.path.exists(YOUTUBE_TOKEN_FILE):
        creds = Credentials.from_authorized_user_file(YOUTUBE_TOKEN_FILE, YOUTUBE_SCOPES)
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            flow = InstalledAppFlow.from_client_secrets_file(YOUTUBE_CLIENT_SECRETS, YOUTUBE_SCOPES)
            creds = flow.run_local_server(port=0)
        with open(YOUTUBE_TOKEN_FILE, "w", encoding="utf-8") as t:
            t.write(creds.to_json())
    return build("youtube", "v3", credentials=creds)

def upload_to_youtube(path, title, description):
    yt = get_youtube_service()
    body = {"snippet": {"title": title[:100], "description": description,
            "tags": ["gaming", "leaks", "shorts", "freefire"], "categoryId": "20"},
            "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False}}
    media = MediaFileUpload(path, chunksize=-1, resumable=True, mimetype="video/*")
    req = yt.videos().insert(part="snippet,status", body=body, media_body=media)
    resp = None
    while resp is None:
        _, resp = req.next_chunk()
    return f"https://youtube.com/watch?v={resp.get('id')}"

def upload_to_tiktok(path, title):
    if not TIKTOK_ACCESS_TOKEN:
        return "TIKTOK_ACCESS_TOKEN غير مضبوط"
    size = os.path.getsize(path)
    r = requests.post("https://open.tiktokapis.com/v2/post/publish/video/init/",
        headers={"Authorization": f"Bearer {TIKTOK_ACCESS_TOKEN}", "Content-Type": "application/json; charset=UTF-8"},
        json={"post_info": {"title": title[:150], "privacy_level": "SELF_ONLY"},
              "source_info": {"source": "FILE_UPLOAD", "video_size": size, "chunk_size": size, "total_chunk_count": 1}},
        timeout=30)
    data = r.json()
    if r.status_code != 200 or data.get("error", {}).get("code") != "ok":
        return f"خطأ تيك توك: {json.dumps(data, ensure_ascii=False)}"
    with open(path, "rb") as f:
        put = requests.put(data["data"]["upload_url"],
            headers={"Content-Range": f"bytes 0-{size-1}/{size}", "Content-Type": "video/mp4"},
            data=f.read(), timeout=120)
    return "تم الرفع على تيك توك" if put.status_code in (200, 201) else f"فشل تيك توك: {put.status_code}"

async def start_cmd(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.message.reply_text("أرسل فيديو مع وصف: السطر الأول عنوان، والباقي وصف وهاشتاغات.")

async def handle_video(update: Update, context: ContextTypes.DEFAULT_TYPE):
    video = update.message.video or update.message.document
    if not video:
        await update.message.reply_text("أرسل ملف فيديو صالحاً.")
        return
    caption = (update.message.caption or "فيديو جديد").strip()
    lines = caption.split("\n", 1)
    title, description = lines[0].strip(), (lines[1].strip() if len(lines) > 1 else caption)
    path = f"temp_{video.file_id}.mp4"
    msg = await update.message.reply_text("جارٍ التحميل...")
    try:
        tg = await context.bot.get_file(video.file_id)
        await tg.download_to_drive(path)
        results = []
        try:
            results.append("يوتيوب: " + upload_to_youtube(path, title, description))
        except Exception as e:
            results.append(f"خطأ يوتيوب: {e}")
        try:
            results.append("تيك توك: " + upload_to_tiktok(path, title))
        except Exception as e:
            results.append(f"خطأ تيك توك: {e}")
        await msg.edit_text("انتهت العملية:\n" + "\n".join(results))
    finally:
        if os.path.exists(path):
            os.remove(path)

def main():
    if not TELEGRAM_BOT_TOKEN:
        raise ValueError("اضبط TELEGRAM_BOT_TOKEN في متغيرات البيئة")
    app = Application.builder().token(TELEGRAM_BOT_TOKEN).build()
    app.add_handler(CommandHandler("start", start_cmd))
    app.add_handler(MessageHandler(filters.VIDEO, handle_video))
    app.run_polling(drop_pending_updates=True)

if __name__ == "__main__":
    main()
