import Image from 'next/image';
import Link from 'next/link';
import { Box, ClipboardList, Eye, Globe2, Goal, Handshake, Mail, MapPin, MessageCircleHeart, Phone, Plane, Ship, TrainFront, Truck } from 'lucide-react';
import ProductPreview from './ProductPreview';
import PublicHeader from './PublicHeader';
import CinematicEarth from './CinematicEarth';
import cinema from './cinematic.module.css';
import ServiceExplorer from './ServiceExplorer';
import TransportArt from './TransportArt';
import JourneyMotion from './JourneyMotion';
import styles from './marketing.module.css';
import s from './iteration.module.css';
import v from './visual.module.css';

const shipper='/sign-up', forwarder='/sign-up';
const images='/melromin-v2/';
const modes=[['air','Air freight'],['sea','Sea freight'],['rail','Rail freight'],['overland','Road freight']];
const credits=[
 ['Rotterdam ships','Michielverbeek','Maasvlakte,_container_schepen_foto1_2014-03-09_11.12.jpg','by-sa/3.0'],
 ['Cargo ship from above','Wilfredo Rodriguez','Aerial_photograph_of_a_cargo_ship.jpg','by-sa/3.0'],
 ['Felixstowe container ship','John Fielding','Container_ship_The_CSCL_Indian_Ocean_in_the_Port_of_Felixstowe_(43954818414).jpg','by/2.0'],
 ['Rotterdam terminal','Guilhem Vellut','Container_terminal_@_Harbour_Tour_@_Spido_@_Rotterdam_(30566683115).jpg','by/2.0'],
 ['Air cargo','MarcelX42','Frankfurt_Airport_Lufthansa_Cargo_Boeing_777-F_D-ALFK_(DSC08044).jpg','by-sa/4.0'],
 ['Rail terminal','Ian Kirk (Zath Ras)','Stourton_Freightliner_container_terminal.jpg','by-sa/4.0'],
 ['Road haulage','Thomas Nugent','Container_lorry_on_the_M8_motorway_-_geograph.org.uk_-_6690366.jpg','by-sa/2.0'],
];
function FooterBrand() {
 return <Link href="/" aria-label="Melromin home" className={s.logo}><Image unoptimized src="/melromin-footer-white.png" alt="Melromin Logo" width={1352} height={512}/></Link>;
}
function Footer(){
 return <footer className={s.footer}><div className={s.wrap}>
  <div className={s.footerGrid}><div><FooterBrand/><p>Melromin Global Network</p><span>International logistics and supply chain</span></div>
   <nav aria-label="Explore Melromin"><h2>Explore</h2><Link href="/About">About Us</Link><Link href="/Services">Services</Link><Link href="/#how-it-works">How It Works</Link></nav>
   <nav aria-label="Account"><h2>Get started</h2><Link href={shipper}>Start as Supplier</Link><Link href={forwarder}>Start as Forwarder</Link><Link href="/sign-in">Login</Link></nav>
   <div className={s.contact}><h2>Contact</h2><a href="mailto:rostam@melromin.co.uk"><Mail size={17} aria-hidden="true"/><span><b>Email:</b> rostam@melromin.co.uk</span></a><a href="tel:+447709875252"><Phone size={17} aria-hidden="true"/><span><b>Phone:</b> 07709875252</span></a><p><MapPin size={17} aria-hidden="true"/><span><b>Location:</b> London, UK</span></p><div className={s.social}><a href="https://www.instagram.com/melrominglobalnetwork/">Instagram</a><a href="https://www.linkedin.com/in/melika-tafazoli/">LinkedIn</a></div></div>
  </div>
  <div className={s.footerEnd}><p>© <span data-copyright-year>{new Date().getUTCFullYear()}</span> Melromin Global Network. All rights reserved.</p><details><summary>Photography credits</summary><ul>{credits.map(([label,author,file,license])=><li key={label}>{label}: <a href={'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file)}>{author}</a> · <a href={'https://creativecommons.org/licenses/'+license+'/'}>CC {license.toUpperCase().replace('/',' ')}</a> · displayed with crops or overlays</li>)}<li>Globe land data: <a href="https://www.naturalearthdata.com/about/terms-of-use/">Natural Earth</a> (public domain)</li></ul></details></div>
 </div></footer>;
}
function Hero(){
 return <section className={cinema.hero} id="cinematic-hero" aria-labelledby="hero-title"><div className={s.wrap}><div className={cinema.layout}>
  <div className={cinema.copy}><p className={s.kicker}><Globe2 size={15} aria-hidden="true"/> GLOBAL FREIGHT MARKETPLACE</p><h1 id="hero-title">Global freight starts with one enquiry.</h1><p>Connect with freight forwarders and keep the shipment conversation in one place.</p><div className={v.actions}><Link className={s.primary} href={shipper}>Start an enquiry</Link><Link className={v.watch} href="#product-preview">Explore the workspace</Link></div></div>
  <CinematicEarth/>
 </div></div></section>;
}
function TransportModes(){
 return <section className={v.transport} aria-labelledby="transport-title"><div className={s.wrap}>
  <div className={v.sectionTop}><div><p className={s.kicker}>TRANSPORT MODES</p><h2 id="transport-title">How does your freight move?</h2></div><Link className={s.inline} href="/Services">Explore Services</Link></div>
  <div className={v.transportRow}>{modes.map(([id,label])=><Link key={id} href={'/Services#'+id}><TransportArt mode={id}/><span>{label}</span></Link>)}</div>
 </div></section>;
}
function Network(){
 return <section className={v.network} aria-labelledby="network-title"><div className={s.wrap}><div className={v.networkGrid}>
  <div><p className={s.kicker}>WHO WE ARE</p><h2 id="network-title">A direct connection in global freight.</h2><p>Melromin is a London-based, non-exclusive network connecting suppliers with freight forwarders.</p><Link className={s.inline} href="/About">About Melromin</Link></div>
  <figure className={v.networkFigure} aria-label="How Melromin connects suppliers and forwarders"><svg viewBox="0 0 510 124" preserveAspectRatio="none" aria-hidden="true"><path d="M65 68C143 68 172 25 255 54s117 22 190 14M65 68c80 15 141 42 190-14s126-20 190 14"/><circle cx="65" cy="68" r="28"/><circle cx="255" cy="54" r="35"/><circle cx="445" cy="68" r="28"/></svg><div className={v.networkNodes}><span><Box size={21}/><b>Suppliers</b></span><span><Globe2 size={24}/><b>Melromin</b></span><span><Ship size={21}/><b>Forwarders</b></span></div><figcaption>HOW THE NETWORK CONNECTS</figcaption></figure>
 </div></div></section>;
}
const steps=[['Describe','Cargo and route',ClipboardList],['Connect','Pick a forwarder',Handshake],['Agree','Chat and contract',MessageCircleHeart]];
function Workflow(){
 return <section className={v.steps} id="how-it-works" aria-labelledby="workflow-title"><div className={s.wrap}><div className={v.sectionTop}><div><p className={s.kicker}>HOW IT WORKS</p><h2 id="workflow-title">From enquiry to agreement</h2></div></div><JourneyMotion><ol className={v.timeline} aria-label="Freight workflow">{steps.map(([label,caption,Icon])=><li key={label}><span><Icon size={21} strokeWidth={1.6} aria-hidden="true"/></span><strong>{label}</strong><small>{caption}</small></li>)}</ol></JourneyMotion></div></section>;
}
function Audiences(){
 return <section className={v.audiences} id="start" aria-label="Supplier and forwarder options"><div className={s.wrap}><div className={v.bento}>
  <article className={v.persona}><Box aria-hidden="true" size={25}/><div><h3>For suppliers</h3><p>Describe your cargo and find a forwarder.</p><Link className={s.primary} href={shipper}>Start as Supplier</Link></div></article>
  <article className={v.personaAlt}><Ship aria-hidden="true" size={25}/><div><h3>For forwarders</h3><p>Review enquiries that fit your services.</p><Link className={s.secondary} href={forwarder}>Start as Forwarder</Link></div></article>
 </div></div></section>;
}
function Home(){return <><Hero/><TransportModes/><Network/><ProductPreview/><Workflow/><Audiences/></>;}
function Interior({label,title,lead,photo,alt,cta}){
 return <section className={s.interior+" "+v.editorialHero}><div className={s.wrap}><div className={s.interiorGrid}><div><p className={s.kicker}>{label}</p><h1>{title}</h1><p>{lead}</p>{cta&&<Link href="/sign-up" className={s.primary}>{cta}</Link>}</div><figure><Image fill priority sizes="(max-width: 800px) 94vw, 44vw" src={images+photo} alt={alt}/><svg className={v.editorialLines} viewBox="0 0 520 340" aria-hidden="true"><path d="M30 293C120 212 222 260 290 155S434 111 501 34"/><circle cx="290" cy="155" r="8"/><circle cx="501" cy="34" r="8"/></svg></figure></div></div></section>;
}
function Closing({title,text,cta}){return <section className={s.closing}><div className={s.wrap}><div><h2>{title}</h2><p>{text}</p></div><Link className={s.primary} href="/sign-up">{cta}</Link></div></section>;}
function About(){return <>
 <Interior label="ABOUT US" title="About Melromin Global Network" lead="We connect businesses with trusted freight forwarders, crafting seamless global logistics with transparency and reliability." photo="cargo-editorial.jpg" alt="Aerial photograph of a cargo ship" cta="Get Started"/>
 <section className={s.journey+" "+v.editorialJourney}><div className={s.wrap}><div className={s.journeyGrid}><h2>Our Journey</h2><div><p>Established in London in 2023, Melromin was driven to eliminate inefficiencies in international shipping. We unite sellers and freight experts on one secure platform, reducing intermediaries and ensuring timely, cost-effective deliveries.</p><p>Today, our suite ranges from cargo insurance to quality inspections, all backed by market-leading protection. Our non-exclusive network fosters growth and trust, globally.</p></div></div><div className={s.principles+" "+v.editorialPrinciples}>
  <article><Goal aria-hidden="true"/><h3>Mission</h3><p>Provide a transparent, streamlined marketplace for direct connections between suppliers and forwarders.</p></article><article><Eye aria-hidden="true"/><h3>Vision</h3><p>A world where shipments are tracked, insured, and delivered seamlessly—redefining trust in logistics.</p></article><article><MessageCircleHeart aria-hidden="true"/><h3>Values</h3><ul><li>Transparency &amp; Trust</li><li>Innovation &amp; Efficiency</li><li>Customer-Centric Service</li><li>Global Collaboration</li></ul></article>
 </div></div></section>
 <section className={s.leadership+" "+v.editorialLeadership}><div className={s.wrap}><h2>Meet Our Leadership</h2><div className={s.leaders}>
 {[[ 'Rostam Cawoosi Zainabadi','Co-Founder & CEO','/rostam.PNG'],['Melika Tafazoli','Co-Founder & CTO','/melika.PNG']].map(([name,title,url])=><article key={name}><div className={s.portrait}><Image fill src={url} alt={name} sizes="(max-width: 600px) 85vw, 300px"/></div><div><h4>{name}</h4><p>{title}</p></div></article>)}
 </div></div></section><Closing title="Ready to Simplify Logistics?" text="Join Melromin Global Network now and unlock efficient, reliable freight solutions worldwide." cta="Get Started"/>
 </>;}
function Services(){return <>
 <section className={v.servicesHero} aria-labelledby="services-title"><Image fill priority src={images+'rotterdam.jpg'} alt="" sizes="100vw"/><div className={s.wrap}><div><p className={s.kicker}>MULTIMODAL FREIGHT</p><h1 id="services-title">Four ways to move freight.</h1><p>Explore air, sea, rail and road before you share your shipment details.</p><Link href="#services-explorer" className={s.primary}>Explore transport modes</Link></div><aside className={v.heroModes} aria-label="Transport modes">{modes.map(([id,label])=><a key={id} href={'#'+id}>{label}</a>)}</aside></div></section>
 <section className={v.services} id="services-explorer"><div className={s.wrap}><div className={v.sectionTop}><div><p className={s.kicker}>FREIGHT EXPLORER</p><h2>Choose a transport mode</h2></div></div><ServiceExplorer/>
  <div className={v.servicesRoles}><article><Box size={24} aria-hidden="true"/><div><h3>For suppliers</h3><p>Route and cargo → enquiry → forwarder</p><Link href={shipper} className={s.inline}>Start an enquiry</Link></div></article><article><Handshake size={24} aria-hidden="true"/><div><h3>For forwarders</h3><p>Review enquiries → discuss → agree</p><Link href={forwarder} className={s.inline}>Join as Forwarder</Link></div></article></div>
 </div></section>
 </>;}
export default function PublicSite({page='home'}){
 return <div className={styles.site+' '+s.site}><a className={styles.skip} href="#marketing-main">Skip to content</a><PublicHeader current={page}/><main id="marketing-main">{page==='services'?<Services/>:page==='about'?<About/>:<Home/>}</main><Footer/></div>;
}
