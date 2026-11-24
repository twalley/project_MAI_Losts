#!/usr/bin/env python3
"""Run the existing suite, then exercise the backend developer's updated contract."""
import runpy
from pathlib import Path

context = runpy.run_path(str(Path(__file__).with_name('integration.py')))
Client = context['Client']
args = context['args']
owner = context['reset_client']
guest = context['anonymous']
other = context['b']
mod = context['mod']
prefix = context['prefix']
PASSWORD = context['PASSWORD']
assert context['post_id'] not in other.call('GET', '/api/Personal/Favorites')

import json
import sqlite3
import urllib.parse
from datetime import datetime, timedelta, timezone

def page(client=guest, **params):
    return client.call('GET', '/api/Post/GetPosts?' + urllib.parse.urlencode(params))

def create(client, title, category='Accessories', kind='Found', location='Корпус № 1 · 1 этаж'):
    return client.call('POST', '/api/Post/CreatePost', {
        'title': title, 'postContent': 'Подробное описание вещи с особой приметой для проверки принадлежности',
        'type': kind, 'category': category, 'location': location,
        'lostOrFoundAt': (datetime.now(timezone.utc) - timedelta(days=1)).isoformat(),
        'phone': '+79991234567', 'imageIds': []
    })

lost = create(other, 'Синий рюкзак ' + prefix, kind='Lost')
found = create(owner, 'Синий рюкзак ' + prefix)
fixtures = [lost, found] + [create(owner, f'Одежда {prefix} {index}', 'Clothes', location='Корпус № 22 · 7 этаж') for index in range(12)]
ids = [post['postId'] for post in fixtures]
with sqlite3.connect(Path(args.data_directory) / 'mai.db') as db:
    db.execute('UPDATE Posts SET CreatedAt = ? WHERE PostId IN (' + ','.join('?' for _ in ids) + ')', ['2026-01-01 12:00:00'] + ids)

first = page(search=prefix, Page=1, PageSize=6)
assert first['total'] == 14 and first['page'] == 1 and first['pageSize'] == 6
all_ids = []
for index in range(1, 4):
    all_ids += [post['postId'] for post in page(search=prefix, Page=index, PageSize=6)['items']]
assert all_ids == sorted(ids, reverse=True) and len(set(all_ids)) == 14
assert [post['postId'] for post in page(search=prefix, type_sort='increase', PageSize=50)['items']] == sorted(ids)
assert page(search=prefix, Page=0, PageSize=0)['pageSize'] == 1
assert page(search=prefix, PageSize=100)['pageSize'] == 50
assert page(search=prefix, Page=2147483647, PageSize=50)['items'] == []
print('PASS updated contract: paginated metadata, stable sorting, complete pages and safe bounds')

matches = page(search='СИНИЙ\tРЮКЗАК ' + prefix)
assert matches['total'] == 2 and {p['category'] for p in matches['items']} == {'accessories'}
assert page(search=prefix, category='accessories')['total'] == 2
assert page(search=prefix, building='Корпус № 1', floor='1')['total'] == 2
assert page(search=prefix, building='Корпус № 22', floor='7')['total'] == 12
assert page(search=prefix, UserId=context['user_b']['userId'])['total'] == 1
assert page(search=prefix, id=context['user_b']['userId'])['total'] == 1
for suffix in ['floor=8', 'category=unknown', 'period=invalid', 'type_sort=invalid']:
    guest.call('GET', '/api/Post/GetPosts?' + suffix, expected=400)
print('PASS server filters: Unicode case-insensitive multiword search, categories, buildings, floors and author')

start = (datetime.now(timezone.utc) + timedelta(hours=3)).replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(hours=3)
with sqlite3.connect(Path(args.data_directory) / 'mai.db') as db:
    for post_id, when in [(lost['postId'], start), (found['postId'], start - timedelta(seconds=1)), (ids[2], start - timedelta(days=6)), (ids[3], start - timedelta(days=6, seconds=1))]:
        db.execute('UPDATE Posts SET LostOrFoundAt = ? WHERE PostId = ?', (when.replace(tzinfo=None).isoformat(' '), post_id))
assert [p['postId'] for p in page(search=prefix, period='today')['items']] == [lost['postId']]
assert page(search=prefix, period='week', PageSize=50)['total'] == 13
assert page(search=prefix, FoundAt=(start + timedelta(hours=3)).date().isoformat())['total'] == 1
matched = owner.call('GET', f"/api/Post/Matches?id={found['postId']}")
assert matched[0]['postId'] == lost['postId'] and len(matched) <= 3
print('PASS Moscow midnight/date boundaries and matching announcements beyond the first page')

text = 'Описание вещи ' + 'я' * (2000 - len('Описание вещи '))
input_data = {'type':'found','category':'accessories','title':found['title'],'postContent':text,'location':found['location'],'lostOrFoundAt':found['lostOrFoundAt'],'imageIds':[]}
updated = owner.call('PUT', f"/api/Post/UpdatePost?id={found['postId']}", input_data)
assert updated['postContent'] == text and updated['category'] == 'accessories'
owner.call('PUT', f"/api/Post/UpdatePost?id={found['postId']}", dict(input_data, postContent=text+'я'), expected=400)
owner.call('PUT', f"/api/Post/ChangePost?id={found['postId']}&option=Title&new_opt=abc", expected=400)
assert len(owner.call('GET', f"/api/Post/GetPost?id={found['postId']}")['postContent']) == 2000
print('PASS 2000-character descriptions in both validation and persistence; invalid edits are rejected')

other.call('PUT', f"/api/Personal/Favorites/{found['postId']}", expected=204)
assert found['postId'] in [p['postId'] for p in page(other, scope='saved')['items']]
assert page(other, scope='mine')['total'] == 1
for endpoint in ['/api/Post/GetPosts?scope=mine', '/api/Post/GetPosts?scope=saved', '/api/Post/Stats?scope=mine']:
    guest.call('GET', endpoint, expected=401)
stats = guest.call('GET', '/api/Post/Stats')
assert stats['total'] >= 14 and len(stats['categories']) >= 2
mod.call('PUT', f"/api/Moderation/Posts/{found['postId']}/Visibility", {'isHidden':True,'reason':'Проверка объединения'})
assert page(search=prefix)['total'] == 13
assert found['postId'] in [p['postId'] for p in page(owner, scope='mine', PageSize=50)['items']]
assert found['postId'] not in [p['postId'] for p in page(other, scope='saved')['items']]
mod.call('PUT', f"/api/Moderation/Posts/{found['postId']}/Visibility", {'isHidden':False})
assert not any('email' in user for user in mod.call('GET','/api/User/GetAllUsers'))
guest.call('GET', '/api/User/GetUserPosts?id=2147483647', expected=404)
print('PASS public/private feed scopes, accurate counts, moderation visibility and user list privacy')

alias = Client(); email = prefix + '-alias@mai.education'
challenge = alias.call('POST','/api/User/SendEmail',{'email':email,'userName':'Совместный API'})
ticket = alias.call('POST','/api/User/CheckCode',{'email':email,'challengeId':challenge['challengeId'],'code':challenge['developmentCode']})['ticket']
version = alias.call('GET','/api/Legal/Terms')['version']
alias.call('POST','/api/User/CreateUser',{'email':email,'ticket':ticket,'password':PASSWORD,'acceptTerms':True,'termsVersion':version})
assert alias.session()['user']['role'] == 'user'
alias.call('POST','/api/User/CreateUser',{'email':email,'passwordHash':PASSWORD},expected=400)
print('PASS developer auth route names use verified registration and persistent sessions')
print('ALL UPSTREAM INTEGRATION CHECKS PASSED')
