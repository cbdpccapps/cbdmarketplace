import test from 'node:test';
import assert from 'node:assert/strict';
import {listingTransactions,listingTransactionLabel,matchesListingTransaction} from '../lib/listing-transactions.ts';
test('dual offers in raw details override the stored single transaction',()=>{
 for(const rawText of ['FOR SALE / LEASE','For sale or for rent','FOR LEASE & SALE','For Sale\nFor Lease','Selling price: 15M\nRental rate: 80,000','𝗙𝗢𝗥 𝗦𝗔𝗟𝗘 / 𝗟𝗘𝗔𝗦𝗘']){
  const p={transaction:'For Sale',rawText};assert.deepEqual(listingTransactions(p),['For Sale','For Lease']);assert.equal(matchesListingTransaction(p,'For Lease'),true);assert.equal(matchesListingTransaction(p,'For Sale'),true);assert.equal(listingTransactionLabel(p),'For Sale / For Lease');
 }
});
test('raw offer is authoritative and investment rent does not imply availability',()=>{
 assert.deepEqual(listingTransactions({transaction:'For Sale',title:'For Sale',rawText:'For Lease only'}),['For Lease']);
 for(const rawText of ['For sale. Rental income 80,000/month','For sale\nNot for lease','For sale\nNo longer available for rent','For sale\nCurrently leased until 2027'])assert.deepEqual(listingTransactions({rawText}),['For Sale']);
 assert.deepEqual(listingTransactions({title:'For sale / for lease'}),['For Sale','For Lease']);
 assert.deepEqual(listingTransactions({transaction:'For Lease',rawText:'Two bedrooms'}),['For Lease']);
});
