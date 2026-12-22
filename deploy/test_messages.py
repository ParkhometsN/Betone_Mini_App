import json,time,unittest
from pathlib import Path
from unittest.mock import Mock
from urllib.error import HTTPError
import messages

class Notifications(unittest.TestCase):
    def test_booking(self):
        shops=json.loads(Path('../src/shops.json').read_text())
        data=dict(branch=1,master='Любой мастер',tier=0,time=int(time.time()*1000)+3600000,names=['Бритье начисто шейвером'])
        image,text,buttons,blocks=messages.visit_card('https://example.org/',shops,data)
        self.assertEqual(blocks[0]['type'], 'paragraph')
        self.assertEqual(blocks[0]['text']['type'], 'bold')
        self.assertEqual(blocks[-2]['cells'][-1][1]['text'],'1 300 ₽')
        self.assertTrue(image.endswith('/shop1.jpg'))
        self.assertIn('Итого 1 300 ₽',text)
        self.assertTrue(buttons[0][0]['web_app']['url'].endswith(str(data['time'])))
        data['names'].append('Мужская стрижка')
        data['master']='Оля'
        self.assertIn('Итого от 3 000 ₽',messages.visit_card('',shops,data)[1])
        for shop in shops:
            data.update(master='Любой мастер',branch=shop['id'],names=list(shop['rates'])[:40])
            image,text,_,_=messages.visit_card('',shops,data)
            self.assertTrue((Path('../public')/image).is_file())
            self.assertLessEqual(len(text.encode('utf-16-le')),2048)

    def test_fallback(self):
        api=Mock(side_effect=[HTTPError('',400,'bad rich',{},None),HTTPError('',400,'bad photo',{},None),True])
        messages.send(api,1,messages.reset_card('https://example.org/'))
        self.assertEqual([x.args[0] for x in api.call_args_list],['sendRichMessage','sendPhoto','sendMessage'])

    def test_timeout(self):
        api=Mock(side_effect=TimeoutError())
        with self.assertRaises(TimeoutError):
            messages.send(api,1,messages.reset_card('https://example.org/'))
        self.assertEqual(api.call_count,1)

    def test_sharing(self):
        import gift_bot as bot, tempfile, base64
        from unittest.mock import patch
        with tempfile.TemporaryDirectory() as d, patch.object(bot,'DB',d+'/test.db'), patch.object(bot,'api') as api:
            api.return_value={'id':'demo'}
            code='a'*24
            bot.prepare_invite(1,code)
            self.assertEqual(api.call_args.args[1]['result']['type'],'photo')
            api.return_value={'rich_message':{'blocks':[{'type':'photo','photo':[{'file_id':'cached'}]}]}}
            def start(arg):
                bot.reply({'chat':{'type':'private','id':1},'text':'/start '+arg})
                self.assertEqual(api.call_args.args[0],'sendRichMessage')
                return api.call_args.args[1]['rich_message']['blocks']
            start('')
            self.assertIn(code,start('invite_'+code)[-2]['buttons'][0]['web_app']['url'])
            api.return_value={'id':'demo'}
            bot.prepare_invite(1,code)
            blocks=api.call_args.args[1]['result']['input_message_content']['rich_message']['blocks']
            self.assertEqual(blocks[0]['photo']['media'],'cached')
            self.assertIn(code,blocks[-1]['buttons'][0]['url'])
            data=[next(iter(bot.previews)),3000,'test','<hello>']
            payload=base64.urlsafe_b64encode(json.dumps(data).encode()).decode().rstrip('=')
            link=bot.create(dict(payload=payload),1)['link']
            self.assertIn('<hello>',start(link.split('=')[1])[2]['text'])
            bot.help_reply(dict(id='query',data='coupon_help'))
            self.assertEqual(api.call_args_list[-2].args[1]['ephemeral_message_parameters'],{'callback_query_id':'query'})
            self.assertEqual(api.call_args.args[0],'answerCallbackQuery')
