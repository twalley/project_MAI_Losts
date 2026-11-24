#!/usr/bin/env python3
"""Integration checks for a disposable local Development server with Mail:Delivery=Local."""
import argparse
import http.cookiejar
import io
import json
import secrets
import sqlite3
import struct
import urllib.error
import urllib.request
import zipfile
import zlib
from datetime import datetime, timedelta, timezone
from pathlib import Path

args_parser = argparse.ArgumentParser()
args_parser.add_argument('--url', default='http://127.0.0.1:5080')
args_parser.add_argument('--data-directory', default='/private/tmp/mai-fullstack-test-data')
args = args_parser.parse_args()
if not args.url.startswith('http://127.0.0.1:'):
    raise SystemExit('Run these checks only against an isolated loopback test server')
PASSWORD = 'Test-Mai-Only-2026!'
prefix = 'qa-' + secrets.token_hex(4)

class Client:
    def __init__(self):
        self.cookies = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cookies))
        self.csrf = None

    def call(self, method, path, body=None, expected=200, content_type=None, csrf=True):
        if method != 'GET' and csrf and self.csrf is None:
            self.session()
        headers = {}
        if method != 'GET' and csrf:
            headers['X-CSRF-TOKEN'] = self.csrf
        if body is not None and not isinstance(body, bytes):
            body = json.dumps(body).encode()
            content_type = 'application/json'
        if content_type:
            headers['Content-Type'] = content_type
        req = urllib.request.Request(args.url + path, data=body, headers=headers, method=method)
        try:
            response = self.opener.open(req)
        except urllib.error.HTTPError as error:
            response = error
        data = response.read()
        assert response.status in (expected if isinstance(expected, tuple) else (expected,)), (method, path, response.status, data[:500])
        return json.loads(data) if data and 'application/json' in response.headers.get('Content-Type', '') else data

    def session(self):
        data = self.call('GET', '/api/Auth/Session')
        self.csrf = data['csrfToken']
        return data

    def register(self, email, name='Студент МАИ', admin=False):
        self.session()
        challenge = self.call('POST', '/api/Auth/RequestCode', {'email': email, 'userName': name, 'purpose': 'Register'})
        assert challenge.get('developmentCode'), 'The test requires the explicit Local delivery mode'
        ticket = self.call('POST', '/api/Auth/VerifyCode', {'email': email, 'challengeId': challenge['challengeId'], 'code': challenge['developmentCode']})['ticket']
        terms = self.call('GET', '/api/Legal/Terms')['version']
        completion = {'email': email, 'ticket': ticket, 'password': PASSWORD, 'acceptTerms': False, 'termsVersion': terms}
        self.call('POST', '/api/Auth/CompleteRegistration', completion, expected=400)
        completion['acceptTerms'] = True
        self.call('POST', '/api/Auth/CompleteRegistration', completion)
        current = self.session()['user']
        assert current['role'] == ('admin' if admin else 'user')
        assert current['acceptedTermsVersion'] == terms
        self.call('POST', '/api/Auth/CompleteRegistration', completion, expected=400)
        return current, challenge

    def publish(self, payload, files, post_id=None, expected=200):
        boundary = 'mai' + secrets.token_hex(12)
        chunks = [f'--{boundary}\r\nContent-Disposition: form-data; name="data"\r\n\r\n'.encode() + json.dumps(payload).encode() + b'\r\n']
        for name, mime, data in files:
            chunks.append(f'--{boundary}\r\nContent-Disposition: form-data; name="files"; filename="{name}"\r\nContent-Type: {mime}\r\n\r\n'.encode() + data + b'\r\n')
        chunks.append(f'--{boundary}--\r\n'.encode())
        return self.call('POST', '/api/Post/Publish' + (f'?id={post_id}' if post_id else ''), b''.join(chunks), expected, 'multipart/form-data; boundary=' + boundary)

def png():
    def chunk(kind, data):
        return struct.pack('!I', len(data)) + kind + data + struct.pack('!I', zlib.crc32(kind + data) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('!2I5B', 2, 2, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(b'\0\x30\x55\xc0\x30\x55\xc0' * 2)) + chunk(b'IEND', b'')

def time_change(challenge_id, field, time_value):
    assert field in ['CreatedAt', 'ExpiresAt']
    with sqlite3.connect(Path(args.data_directory) / 'mai.db') as db:
        db.execute(f'UPDATE LoginChallenges SET {field} = ? WHERE Id = ?', (time_value, challenge_id))

anonymous = Client()
assert anonymous.call('GET', '/api/Health')['status'] == 'ok'
anonymous.session()
anonymous.call('POST', '/api/Post/CreatePost', {}, expected=401)
anonymous.call('GET', '/api/Moderation/Summary', expected=401)
anonymous.call('POST', '/api/Auth/RequestCode', {'email': 'user@example.com', 'userName': 'Студент'}, expected=400)
print('PASS: anonymous restrictions and university email domain')

a, b, c, mod = Client(), Client(), Client(), Client()
email_a, email_b, email_c = (prefix + suffix + '@mai.education' for suffix in ['-a', '-b', '-c'])
user_a, challenge_a = a.register(email_a, 'Автор находки')
user_b, _ = b.register(email_b, 'Первый собеседник')
user_c, _ = c.register(email_c, 'Второй собеседник')
mod.session()
mod.call('POST', '/api/Auth/Login', {'email': 'moderator@mai.education', 'password': PASSWORD}, expected=(200,401))
if mod.session()['user'] is None:
    user_mod, _ = mod.register('moderator@mai.education', 'Модератор', admin=True)
else:
    assert mod.session()['user']['role'] == 'admin'
print('PASS: email verification, password setup, agreement acceptance and one-time tickets')

payload = {'type': 'Found', 'category': 'Accessories', 'title': 'Тестовый рюкзак ' + prefix, 'postContent': 'Рюкзак с конспектами и особой приметой внутри кармана', 'location': 'Корпус № 2 · 3 этаж · 305', 'lostOrFoundAt': (datetime.now(timezone.utc) - timedelta(days=1)).isoformat(), 'phone': '+7 (999) 123-45-67', 'telegram': 'https://t.me/mai_student', 'imageIds': [], 'postedUserId': user_b['userId']}
jpeg = Path(__file__).resolve().parent / 'fixtures/photo.jpg'
files = [('photo.jpg', 'image/jpeg', jpeg.read_bytes()), ('photo.png', 'image/png', png())]
post = a.publish(payload, files)
post_id = post['postId']
assert post['postedUserId'] == user_a['userId'] and len(post['images']) == 2
assert post['phone'] == '+79991234567' and post['telegram'] == 'mai_student'
public = anonymous.call('GET', f'/api/Post/GetPost?id={post_id}')
assert not public.get('phone') and not public.get('telegram') and 'email' not in public
anonymous.call('GET', f'/api/Post/GetPostCreator?id={post_id}', expected=401)
assert b.call('GET', f'/api/Post/GetPostCreator?id={post_id}')['phone'] == '+79991234567'
image = anonymous.call('GET', post['images'][0]['url'])
assert image[:4] == b'RIFF' and image[8:12] == b'WEBP'
print('PASS: real JPEG/PNG upload, image processing, authoritative author and hidden contacts')

payload['imageIds'] = [photo['imageId'] for photo in post['images']]
post = a.publish(payload, [('third.webp', 'image/webp', image)] + files, post_id)
assert len(post['images']) == 5
invalid = dict(payload, title='Изменение не должно сохраниться', imageIds=[photo['imageId'] for photo in post['images'][:4]])
a.publish(invalid, [('fake.png', 'image/png', b'<script>not an image</script>')], post_id, expected=400)
unchanged = a.call('GET', f'/api/Post/GetPost?id={post_id}')
assert unchanged['title'] == payload['title'] and len(unchanged['images']) == 5
payload['imageIds'] = [photo['imageId'] for photo in post['images']]
a.publish(payload, files[:1], post_id, expected=400)
payload['imageIds'] = list(reversed(payload['imageIds']))[:4]
post = a.publish(payload, [], post_id)
assert len(post['images']) == 4 and post['images'][0]['imageId'] == payload['imageIds'][0]
payload['phone'] = None; payload['telegram'] = None; payload['imageIds'] = []
post = a.publish(payload, [], post_id)
assert not post['phone'] and not post['telegram'] and not post['images']
print('PASS: five-photo limit, WebP upload, atomic validation, ordering and clearing optional fields')

b.call('PUT', f'/api/Post/ChangePostStatus?id={post_id}&status=Closed', expected=403)
b.call('DELETE', f'/api/Post/DeletePost?id={post_id}', expected=403)
b.call('GET', '/api/Moderation/Summary', expected=403)
b.call('PUT', f'/api/User/UpgradeRole?id={user_b["userId"]}&role_=Admin', expected=403)
a.call('PUT', f'/api/Post/ChangePostStatus?id={post_id}&status=Returned', expected=400, csrf=False)
print('PASS: ownership, moderator role and CSRF enforcement')

thread_b = b.call('POST', f'/api/Chat/Start?postId={post_id}')['conversationId']
thread_c = c.call('POST', f'/api/Chat/Start?postId={post_id}')['conversationId']
assert thread_b != thread_c
b.call('POST', f'/api/Chat/Messages?conversationId={thread_b}', {'text': 'Здравствуйте, кажется, это мой рюкзак'})
c.call('POST', f'/api/Chat/Messages?conversationId={thread_c}', {'text': 'Другой личный разговор'})
a.call('POST', f'/api/Chat/Messages?conversationId={thread_b}', {'text': 'Назовите особую примету'})
b.call('GET', f'/api/Chat/Messages?conversationId={thread_c}', expected=404)
mod.call('GET', f'/api/Chat/Messages?conversationId={thread_b}', expected=404)
assert len(b.call('GET', f'/api/Chat/Messages?conversationId={thread_b}')['items']) == 2
assert len(a.call('GET', '/api/Chat/Conversations')['items']) >= 2
print('PASS: isolated private conversations, message persistence and participant-only access')

b.call('PUT', f'/api/Personal/Favorites/{post_id}', expected=204)
assert post_id in b.call('GET', '/api/Personal/Favorites')
assert post_id not in c.call('GET', '/api/Personal/Favorites')
search = b.call('POST', '/api/Personal/Searches', {'title': 'Рюкзак в корпусе 2', 'filters': {'query': 'рюкзак', 'type': 'all', 'category': 'Аксессуары', 'building': 'Корпус № 2', 'floor': '3', 'period': '7', 'activeOnly': True}})
assert any(s['id'] == search['id'] for s in b.call('GET', '/api/Personal/Searches'))
c.call('DELETE', f'/api/Personal/Searches/{search["id"]}', expected=404)
report = b.call('POST', '/api/Reports', {'postId': post_id, 'reason': 'Спам или реклама', 'details': 'Проверка обработки жалобы'})
b.call('POST', '/api/Reports', {'postId': post_id, 'reason': 'Спам или реклама'}, expected=409)
mod.call('PUT', f'/api/Moderation/Reports/{report["reportId"]}', {'status': 'Resolved', 'note': 'Проверено'})
mod.call('PUT', f'/api/Moderation/Posts/{post_id}/Visibility', {'isHidden': True, 'reason': 'Проверка модерации'})
anonymous.call('GET', f'/api/Post/GetPost?id={post_id}', expected=404)
assert not any(p['postId'] == post_id for p in anonymous.call('GET', '/api/Post/GetPosts')['items'])
assert a.call('GET', f'/api/Post/GetPost?id={post_id}')['isHidden']
mod.call('PUT', f'/api/Moderation/Posts/{post_id}/Visibility', {'isHidden': False})
assert anonymous.call('GET', f'/api/Post/GetPost?id={post_id}')['isHidden'] is False
assert mod.call('GET', '/api/Moderation/Reports')['items']
assert mod.call('GET', '/api/Moderation/Logs')['items']
xlsx = mod.call('GET', '/api/Moderation/Export')
with zipfile.ZipFile(io.BytesIO(xlsx)) as archive:
    assert 'xl/worksheets/sheet1.xml' in archive.namelist()
    assert b'inlineStr' in archive.read('xl/worksheets/sheet1.xml')
print('PASS: account favorites/searches, reports, moderation, audit and real XLSX export')

old_session = Client(); old_session.call('POST', '/api/Auth/Login', {'email': email_a, 'password': PASSWORD}); old_session.session()
time_change(challenge_a['challengeId'], 'CreatedAt', '2000-01-01 00:00:00')
reset_client = Client()
challenge = reset_client.call('POST', '/api/Auth/RequestCode', {'email': email_a, 'purpose': 'ResetPassword'})
ticket = reset_client.call('POST', '/api/Auth/VerifyCode', {'email': email_a, 'challengeId': challenge['challengeId'], 'code': challenge['developmentCode']})['ticket']
reset_client.call('POST', '/api/Auth/ResetPassword', {'email': email_a, 'ticket': ticket, 'password': PASSWORD+'new', 'acceptTerms': True, 'termsVersion': reset_client.call('GET', '/api/Legal/Terms')['version']})
reset_client.session()
assert old_session.session()['user'] is None
assert a.session()['user'] is None
reset_client.call('DELETE', f'/api/Post/DeletePost?id={post_id}', expected=204)
assert len(b.call('GET', f'/api/Chat/Messages?conversationId={thread_b}')['items']) == 2
b.call('POST', f'/api/Chat/Messages?conversationId={thread_b}', {'text': 'Нельзя отправлять к удалённому объявлению'}, expected=409)
print('PASS: password recovery revokes old sessions; deleted posts preserve read-only chat history')

bad = Client(); email_bad = prefix+'-attempts@mai.education'
challenge = bad.call('POST', '/api/Auth/RequestCode', {'email': email_bad, 'userName': 'Проверка'})
bad.call('POST', '/api/Auth/RequestCode', {'email': email_bad, 'userName': 'Проверка'}, expected=429)
wrong = str((int(challenge['developmentCode'])+1) % 1000000).zfill(6)
for _ in range(5):
    bad.call('POST', '/api/Auth/VerifyCode', {'email': email_bad, 'challengeId': challenge['challengeId'], 'code': wrong}, expected=400)
bad.call('POST', '/api/Auth/VerifyCode', {'email': email_bad, 'challengeId': challenge['challengeId'], 'code': challenge['developmentCode']}, expected=400)
expired_email = prefix+'-expired@mai.education'
challenge = bad.call('POST', '/api/Auth/RequestCode', {'email': expired_email, 'userName': 'Проверка'})
time_change(challenge['challengeId'], 'ExpiresAt', '2000-01-01 00:00:00')
bad.call('POST', '/api/Auth/VerifyCode', {'email': expired_email, 'challengeId': challenge['challengeId'], 'code': challenge['developmentCode']}, expected=400)
print('PASS: resend throttling, expiry, attempt limits and code replay protection')
print('ALL INTEGRATION CHECKS PASSED')
