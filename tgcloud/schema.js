import {table,text,integer} from 'sdk/db'
export const wallets=table('wallets',{
 uid:integer('uid').primaryKey(), code:text('code').unique().notNull(),
 ref:text('ref'), used:integer('used').notNull(), version:integer('version').notNull(),
 history:text('history').notNull()
})
export const gifts=table('gifts',{
 id:text('id').primaryKey(), owner:integer('owner').notNull(), payload:text('payload').notNull(), expires:integer('expires').notNull()
})
