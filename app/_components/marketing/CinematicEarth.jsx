import InteractiveEarthClient from './InteractiveEarthClient';
import geometry from './cinematic-routes.json';
import c from './cinematic.module.css';

export default function CinematicEarth(){
  return <figure className={c.earth} aria-label="Earth at twilight with illustrative freight routes">
    <div className={c.stage} data-cinematic-stage>
      <picture>
        <source media="(max-width: 700px)" srcSet="/melromin-v2/cinematic-earth-small.webp"/>
        <img className={c.planet} src="/melromin-v2/cinematic-earth.webp" width="1240" height="1240" fetchPriority="high" alt=""/>
      </picture>
      <svg className={c.routes} viewBox="0 0 1000 1000" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="cinematic-arc" x1="0" x2="1" y1="1" y2="0">
            <stop stopColor="#49a9e9" stopOpacity=".45"/><stop offset=".49" stopColor="#79efe0"/><stop offset="1" stopColor="#8bbcff" stopOpacity=".8"/>
          </linearGradient>
        </defs>
        {geometry.arcs.map((d,i)=><g key={i} className={i>3?c.secondaryArc:undefined}>
          <path className={c.arcBloom} d={d}/>
          <path className={c.arc} d={d} stroke="url(#cinematic-arc)" pathLength="100"/>
          <path className={c.travel} d={d} pathLength="100" style={{'--delay':(i*.098).toFixed(3)+'s'}}/>
        </g>)}
        {geometry.points.map(([x,y],i)=><g key={i}>
          <circle className={c.beaconHalo} cx={x} cy={y} r="11"/>
          <circle className={c.beaconPulse} cx={x} cy={y} r="10" style={{'--delay':(i*.075).toFixed(3)+'s','--x':x+'px','--y':y+'px'}}/>
          <circle className={c.beacon} cx={x} cy={y} r="3.1"/>
        </g>)}
      </svg>
      <InteractiveEarthClient/>
    </div>
    <button type="button" className={c.motionToggle} data-earth-pause aria-label="Pause globe motion" aria-pressed="false">
      <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path className={c.pauseMark} d="M7 5v10m6-10v10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path className={c.playMark} d="m7 5 8 5-8 5z" fill="currentColor"/></svg>
    </button>
    <figcaption className={c.note}>Illustrative routes, not live tracking or network coverage. <a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/">Earth imagery: NASA</a></figcaption>
  </figure>;
}
