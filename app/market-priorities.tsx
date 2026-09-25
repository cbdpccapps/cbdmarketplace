"use client";
import { useState } from 'react';
import { demandByType, demandByProject, rankMarketListings, type MarketListing } from '../lib/market-demand';

function Bars({ rows, maximum }: { rows: { label: string; count: number }[]; maximum: number }) {
  return <div className="demand-bars">{rows.map(row => <div className="demand-bar" key={row.label}>
    <span>{row.label}</span><div aria-hidden="true"><i style={{ width: `${row.count / maximum * 100}%` }} /></div><strong>{row.count}</strong>
  </div>)}</div>;
}
export function MarketPriorities<T extends MarketListing>({ properties, onOpen }: { properties: T[]; onOpen: (p: T) => void }) {
  const [transaction, setTransaction] = useState('All');
  const [chart, setChart] = useState('type');
  const ranked = rankMarketListings(properties, transaction);
  return <section className="market-priorities" aria-labelledby="market-priorities-title">
    <div className="home-section-heading"><div><span className="eyebrow">REPORT-BASED MARKETING PRIORITIES</span>
      <h2 id="market-priorities-title">Top 5 listings to market</h2>
      <p>Active shared inventory ranked against CBD’s September 15–21, 2026 demand report, with context from September 1–14.</p>
    </div><label className="priority-select">Show<select value={transaction} onChange={e => setTransaction(e.target.value)}><option>All</option><option>For Sale</option><option>For Lease</option></select></label></div>
    <div className="demand-kpis"><div><strong>273</strong><span>Unique opportunities</span></div><div><strong>44.7%</strong><span>Condo share · 122 of 273</span></div><div><strong>75</strong><span>BGC + Makati condo location mentions</span></div><div><strong>72</strong><span>Opportunities with timing cues</span></div></div>
    <p className="demand-note">Report period: September 15–21, 2026. All report requirements are unverified (0 verified active). Ranking updates with your inventory; report evidence stays fixed until a newer report is added.</p>
    <div className="priority-cards">{ranked.map((item, index) => <article className="priority-card" key={item.property.id}>
      <button className="priority-photo" onClick={() => onOpen(item.property)} aria-label={`Open ${item.property.title}`}><img src={item.property.image} alt="" loading="lazy" /><span>#{index + 1} · {item.property.transaction}</span></button>
      <div className="priority-content"><span className="eyebrow">{item.property.projectName || item.segment}</span><button className="priority-title" onClick={() => onOpen(item.property)}>{item.property.title}</button>
      <p>{item.property.location}</p><strong>{item.property.priceLabel || 'Price not provided'}</strong>
      <div className="priority-score"><span>Marketing priority</span><strong>{item.score}<small>/100</small></strong></div>
      <p className="priority-reason">{item.named ? `${item.named.count} reported opportunities name ${item.named.label}.` : `${item.count} reported opportunities are in this property segment.`} {item.parts[2].points ? item.parts[2].reason : 'Selected on segment demand and available listing information.'}</p>
      <details><summary>Why this listing was selected</summary><div className="priority-breakdown">{item.parts.map(part => <div key={part.label}><b>{part.label} <span>{part.points}/{part.max}</span></b><p>{part.reason}</p></div>)}</div>
        <p><b>Before marketing:</b> {item.gaps.length ? `${item.gaps.join('; ')}. ` : ''}Reconfirm availability and owner terms. Match transaction, budget, bedrooms, size and use with the client; this score does not establish a client match.</p>
      </details><button className="btn secondary" onClick={() => onOpen(item.property)}>View listing</button></div>
    </article>)}</div>
    {ranked.length < 5 && <p className="demand-note">{ranked.length ? `Showing ${ranked.length} eligible listings.` : 'No eligible listings for this selection.'} Only active, shared, non-sample inventory in the report’s mapped property segments is ranked. Private, sold, leased, reserved and inactive listings are excluded.</p>}
    <details className="demand-evidence" open><summary>Demand evidence and market movement</summary>
      <div className="demand-analysis"><div className="demand-chart"><div className="demand-chart-tabs" role="group" aria-label="Demand chart"><button aria-pressed={chart === 'type'} onClick={() => setChart('type')}>Property types</button><button aria-pressed={chart === 'project'} onClick={() => setChart('project')}>Named projects</button></div>
        <h3>{chart === 'type' ? 'Where demand is concentrated' : 'Projects specifically requested'}</h3><p>Unique opportunities · September 15–21, 2026</p><Bars rows={chart === 'type' ? demandByType : demandByProject} maximum={chart === 'type' ? 122 : 6} />
        <p className="demand-note">{chart === 'type' ? 'Eight categories shown in the report total 253; the remaining 20 opportunities are outside this chart. Condo share uses all 273 opportunities.' : 'Project counts can overlap when a requirement accepts multiple buildings. Unspecified Serendra is kept separate and is not added to One or Two Serendra.'} Source: September 15–21 report, p. 2.</p>
      </div><div className="demand-movement"><h3>What changed across the reports</h3>
        <div><b>Condos · recurring core</b><p>September 1–7: BGC/Makati and named premium projects. September 8–14: Serendra and Garden Towers persist. September 15–21: BGC/Makati remain core, with Two Serendra, Uptown and Rockwell recurring.</p></div>
        <div><b>Houses · premium demand returns</b><p>September 8–14 emphasized practical QC and southern locations. September 15–21 highlights Forbes Park, Bel-Air, San Lorenzo and Ayala Alabang.</p></div>
        <div><b>Warehouse and land · locations rotate</b><p>Earlier warehouse demand centered on Bicutan, Marikina and Muntinlupa/San Pedro, then QC/Caloocan/Cavite. The latest report broadens to South Metro and Bulacan; land demand shifts outward to Cavite, Laguna and Bulacan.</p></div>
        <p className="demand-note">These are directional themes, not growth rates. Source-post coverage differs sharply (1,511 vs. 15,118 posts in the two PDF reports), so raw week-to-week counts are not treated as market growth. No population demographics are inferred from individual client descriptions.</p>
      </div></div>
    </details>
    <details className="demand-method"><summary>Scoring method and sources</summary><p>This site’s transparent prioritization formula: property-type demand 35 points (count ÷ 122 × 35); named-project demand 25 (count ÷ 6 × 25); matching reported location 15; recurring condo signal 10; stated price, area and location 5 each. Values are rounded per component. This is a marketing score, not a sale probability, valuation or report-issued rating. Ties use listing ID. Sale/lease selection filters inventory; the report charts combine transactions.</p>
    <p>Unknown or uncharted segments are not assigned invented demand counts. Office and resort listings are not ranked by this version because the latest chart does not provide separate counts for them. The five selections can all be condos when that is where the strongest scored evidence falls.</p>
    <ul><li>CBD Weekly Real Estate Demand Report, September 15–21, 2026 FINAL: pp. 1–2 (KPIs, category/project charts and direction).</li><li>September 14, 2026 Weekly Real Estate Demand Report: pp. 1–4, 6 and 13 (September 8–14 results, recurring themes and methodology).</li><li>September 7, 2026 Weekly Sales Opportunity Report: “Weekly Dashboard” row 35, “Top Priorities” rows 5–9, and “Methodology & QA” rows 5–12 (September 1–7 context and verification standards).</li></ul>
    </details>
  </section>;
}
