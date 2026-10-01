import unittest
from demand_rules import specifications, group_requirements

class DemandRulesTests(unittest.TestCase):
    def test_budget_units_and_ranges(self):
        self.assertEqual(specifications('Budget: 22-25M Cash', 'For Sale')['budgetMax'],25000000)
        self.assertEqual(specifications('Budget: 70k max', 'For Lease')['budgetMax'],70000)
        for text in ['Budget: 350/sqm','Budget: 2k/sqm','Budget: 100k per sqm','Budget: 20k per night','Budget: 100k annual']:
            self.assertNotIn('budgetMax',specifications(text,'For Lease'))
    def test_unknown_or_ambiguous_specs_stay_unknown(self):
        self.assertNotIn('budgetMax',specifications('Budget: 50k. Budget: 100k.','For Lease'))
        self.assertNotIn('areaMin',specifications('Lot area: 1000sqm; floor area: 500sqm','For Sale'))
        self.assertNotIn('areaMax',specifications('minimum 500 sqm','For Lease'))
        self.assertEqual(specifications('200-400 sqm warehouse','For Lease')['areaMax'],400)
        self.assertEqual(specifications('1BR or Studio','For Lease')['beds'],[0,1])
    def rows(self, items):
        return [({'report':str(i),'ref':str(i),'segment':'Condo','transaction':'For Sale'},text,author) for i,(text,author) in enumerate(items)]
    def test_known_different_authors_are_not_merged(self):
        text='looking to buy a condominium in makati with a budget of 25 million'
        rows=self.rows([(text,''),(text,'person a'),(text,'person b')]);group_requirements(rows)
        self.assertNotEqual(rows[1][0]['key'],rows[2][0]['key'])
    def test_long_prefix_only_merges_unambiguous_requirements(self):
        text='looking to buy a one bedroom condominium in park terraces makati for end use with parking and a budget of twenty five million pesos'
        rows=self.rows([(text+' facing east',''),(text,'')]);group_requirements(rows)
        self.assertEqual(rows[0][0]['key'],rows[1][0]['key'])
        rows=self.rows([(text+' facing east',''),(text+' facing west',''),(text,'')]);group_requirements(rows)
        self.assertEqual(len(set(r[0]['key'] for r in rows)),3)

if __name__=='__main__':unittest.main()
