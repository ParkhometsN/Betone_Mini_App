import tempfile
import unittest
import coupons

class Coupons(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.db = directory.name+'/demo.db'

    def wallet(self, uid, **data):
        return coupons.handle(self.db, data, uid)

    def visit(self, uid, visit, choice, service='Мужская стрижка'):
        return self.wallet(uid, visit=visit, choice=choice, amount=1700, service=service)

    def test_referral(self):
        code = self.wallet(1)['code']
        self.assertIn('error',self.wallet(1,invite=code))
        self.assertTrue(self.wallet(2,invite=code)['friend'])
        self.assertIn('error',self.visit(2,1,'friend','Бритьё'))
        self.assertEqual(self.wallet(1)['rewards'],0)
        for _ in range(2):
            self.assertEqual(self.visit(2,1,'friend')['discount'],500)
        self.assertEqual(self.wallet(1)['rewards'],1)
        self.assertIn('error',self.visit(2,2,'friend'))
        self.assertEqual(self.visit(1,3,'reward')['discount'],500)
        self.assertEqual(self.wallet(1)['rewards'],0)

    def test_first(self):
        self.assertEqual(self.visit(3,4,'first')['discount'],340)
        self.assertIn('error',self.visit(3,5,'first'))

    def test_used_history(self):
        code=self.wallet(1)['code']
        for friend in (2,3):
            self.wallet(friend,invite=code)
            self.visit(friend,1,'friend')
            self.visit(1,friend,'reward')
        self.assertEqual(self.wallet(1)['redeemed'],['reward','reward'])

    def test_clear(self):
        import gift_bot
        from unittest.mock import patch
        msg={'chat':{'type':'private','id':1},'from':{'id':1},'message_id':22,'text':'/clear'}
        self.visit(1,1,'first')
        self.visit(2,2,'first')
        with patch.object(gift_bot,'DB',self.db),patch.object(gift_bot,'api') as api:
            gift_bot.reply(dict(msg,chat={'type':'group','id':1}))
            api.assert_not_called()
            self.assertFalse(self.wallet(1)['first'])
            gift_bot.reply(msg)
            self.assertTrue(self.wallet(1)['first'])
            self.assertFalse(self.wallet(2)['first'])
            self.assertEqual(coupons.reset_version(self.db,1),22)
            self.assertEqual(self.wallet(1)['redeemed'],[])
            self.visit(1,3,'first')
            gift_bot.reply(msg)
            self.assertFalse(self.wallet(1)['first'])
