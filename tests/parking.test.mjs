import test from 'node:test';
import assert from 'node:assert/strict';
import {extractParkingSlots, listingParkingSlots} from '../lib/parking.ts';

test('extracts slot counts separately from parking rates and other property numbers',()=>{
  for(const [text, count] of [
    ['6 Designated Parking Slots\nSingle Parking: ₱8,960/slot/month\nTandem Parking: ₱15,120/month',6],
    ['Parking Allocation: 1 Slot\nSingle Parking Slot: ₱8,960/month',1],
    ['2 Parking Slots Available\nRent: ₱289,275/month',2],
    ['5-Car Parking Capacity',5],['Covered Parking for 2 Vehicles',2],
    ['2 Spacious Parking Slots Near the Elevator',2],['Parking: 1',1],
    ['Six designated parking slots',6],['No parking slot',0],
    ['Parking: ₱15,120/month',null],['Parking: PHP 5,000 per slot',null],
    ['Basement Parking Area: 298.60 sqm',null],['₱5,000 parking fee',null],
    ['Parking available at basement level 3',null],['Parking: 5000/month',null],
    ['2 parking slots\n2 parking slots included',2],['1,200 parking spaces',1200],
  ]) assert.equal(extractParkingSlots(text),count,text);
});
test('repairs existing fee values, fills explicit missing counts, and preserves manual counts',()=>{
  const rawText='6 Designated Parking Slots\nParking: ₱ 15,120/month';
  assert.equal(listingParkingSlots({parking:15120,rawText}),6);
  assert.equal(listingParkingSlots({parking:0,rawText}),6);
  assert.equal(listingParkingSlots({parking:4,rawText}),4);
  assert.equal(listingParkingSlots({parking:8960,rawText:'Parking: ₱8,960/month'}),0);
  assert.equal(listingParkingSlots({parking:289275,rawText:'Rent: ₱289,275/month\n2 Parking Slots Available'}),2);
  assert.equal(listingParkingSlots({parking:1200,rawText:'1,200 parking spaces'}),1200);
});
