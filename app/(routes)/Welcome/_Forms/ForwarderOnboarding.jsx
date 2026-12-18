'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Building2, Check, ChevronsUpDown, Globe2, LoaderCircle, Plane, ShieldCheck, Ship, TrainFront, Truck, UserRound } from 'lucide-react';
import { Countries } from '@/app/constants/constants';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import styles from './forwarderOnboarding.module.css';

const steps = [
  { label: 'Company details', short: 'Company', note: 'Your registered business', icon: Building2,
    description: 'Start with the details of your registered business.' },
  { label: 'Professional profile', short: 'Profile', note: 'Contact and experience', icon: UserRound,
    description: 'Tell partners who you are and how to reach you.' },
  { label: 'Freight services', short: 'Services', note: 'How you move freight', icon: Globe2,
    description: 'Select all the transport modes your company offers.' },
];
const modes = [
  { label:'Air Freight', value:'Air Freight', icon:Plane },
  { label:'Sea Freight', value:'Sea Freight', icon:Ship },
  { label:'Rail Freight', value:'Rail Freight', icon:TrainFront },
  // Keep the stored value used by existing quotes, filters and profiles.
  { label:'Road Freight', value:'Overland Freight', icon:Truck },
];
const initial = { companyname:'', selectedCounty:'', Phone:'', Address:'', dial:'', national:'', Ex:'', des:'', transportation:[] };
const stripPhone = value => value.replace(/[\s().-]/g, '');
const dialDigits = value => value.trim().replace(/^\+/, '');
const digits = v => /^\d+$/.test(v);

function errorsFor(step, values) {
  const errors = {};
  if (step === 0) {
    if (!values.companyname.trim()) errors.companyname = 'Enter your company name.';
    if (!values.Phone.trim()) errors.Phone = 'Enter your company registration number.';
    if (!values.Address.trim()) errors.Address = 'Enter your company address.';
  } else if (step === 1) {
    const dial = dialDigits(values.dial);
    const number = stripPhone(values.national);
    if (!/^[1-9]\d{0,2}$/.test(dial)) errors.dial = 'Enter a country code, for example +44.';
    if (!digits(number) || number.length < 6 || dial.length + number.length > 15) {
      errors.national = 'Enter a valid contact number without the country code.';
    }
    if (!/^\d+$/.test(values.Ex.trim())) errors.Ex = 'Enter your years of experience as a whole number.';
    if (values.des.trim().length <= 10) errors.des = 'Enter a company description of at least 11 characters.';
  } else if (!values.transportation.length) errors.transportation = 'Select at least one freight service.';
  return errors;
}

function Field({ name, label, value, onChange, error, multiline, ...props }) {
  const El = multiline ? 'textarea' : 'input';
  return <div className={styles.field}>
    <label htmlFor={name}>{label}</label>
    <El id={name} name={name} value={value} onChange={onChange} aria-invalid={error ? true : undefined}
      aria-describedby={error ? name + '-error' : undefined} {...props} />
    {error && <p id={name + '-error'} className={styles.error} role="alert">{error}</p>}
  </div>;
}

function Country({ value, onChange }) {
  const [open, setOpen] = useState(false);
  return <div className={styles.field}>
    <label htmlFor="country">Country <span className={styles.optional}>Optional</span></label>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" id="country" className={styles.countryTrigger} aria-label={value ? 'Country: ' + value : 'Country: Choose a country'}>
          <Globe2 size={17} aria-hidden="true" />
          <span data-empty={!value}>{value || 'Choose a country'}</span>
          <ChevronsUpDown size={16} aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className={styles.countryMenu} aria-label="Choose a country">
        <Command label="Search countries" loop>
          <CommandInput placeholder="Search countries…" autoComplete="off" />
          <CommandList>
            <CommandEmpty>No countries found.</CommandEmpty>
            {value && <CommandItem value="Clear selected country" onSelect={() => { onChange(''); setOpen(false); }}>
              Clear selection
            </CommandItem>}
            {Countries.map(({ label, value: country }) => <CommandItem key={country} value={country}
              onSelect={() => {onChange(country); setOpen(false);}}>
              <span>{label}</span>{value === country && <Check size={15} aria-label="Current country" />}
            </CommandItem>)}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  </div>;
}

function Progress({ current, reached, onStep, loading, mobile = false }) {
  return <nav aria-label="Onboarding steps" className={mobile ? styles.mobileProgress : styles.desktopProgress}>
    <ol>{steps.map(({label, short, note}, index) => (
      <li key={label} data-current={current === index} data-complete={current > index}>
        <button type="button" onClick={() => onStep(index)} aria-current={current === index ? 'step' : undefined}
          aria-label={`Step ${index+1}: ${label}`} disabled={loading || index > reached}>
          <span className={styles.stepNumber} aria-hidden="true">{current > index ? <Check size={15} /> : `0${index+1}`}</span>
          <span className={styles.stepText}><strong>{mobile ? short : label}</strong>{!mobile && <small>{note}</small>}</span>
        </button>
      </li>
    ))}</ol>
  </nav>;
}

export default function ForwarderOnboarding({ onAdd, loading, saveError }) {
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [values, setValues] = useState(initial);
  const [attempted, setAttempted] = useState({});
  const title = useRef(null);
  const form = useRef(null);
  const navigationRequested = useRef(false);
  const pending = useRef(false);
  const errors = errorsFor(step, values);
  const visibleError = key => attempted[step] ? errors[key] : undefined;
  const current = steps[step];
  const StepIcon = current.icon;

  useEffect(() => {
    if (!navigationRequested.current) return;
    navigationRequested.current = false;
    title.current?.focus();
  }, [step]);

  function move(next) {
    if (next === step || loading || pending.current) return;
    navigationRequested.current = true;
    setStep(next);
  }
  function update(key, value) {
    setValues(previous => ({...previous, [key]:value}));
  }
  function switchMode(value) {
    setValues(previous => ({
      ...previous, transportation:previous.transportation.includes(value)
        ? previous.transportation.filter(item => item !== value) : [...previous.transportation,value],
    }));
  }
  function focusProblem(key) {
    requestAnimationFrame(() => {
      const target = form.current?.elements.namedItem(key);
      if (target?.focus) target.focus();
      else if (key === 'transportation') form.current?.querySelector('[name="transportation"]')?.focus();
    });
  }
  async function submit(event) {
    event.preventDefault();
    if (loading || pending.current) return;
    setAttempted(old => ({...old, [step]:true}));
    const invalid = Object.keys(errors)[0];
    if (invalid) {
      focusProblem(invalid);
      return;
    }
    if (step < steps.length - 1) {
      setReached(Math.max(reached,step + 1));
      move(step + 1);
      return;
    }
    const earlier = [0,1].find(index => Object.keys(errorsFor(index, values)).length);
    if (earlier !== undefined) {
      setAttempted(old => ({...old,[earlier]:true}));
      move(earlier);
      return;
    }
    pending.current = true;
    try {
      await onAdd({
        companyname:values.companyname.trim(), Address:values.Address.trim(),
        selectedCounty:values.selectedCounty || null, Phone:values.Phone.trim(),
        Mobile:'+' + dialDigits(values.dial) + stripPhone(values.national),
        Ex:values.Ex.trim(), des:values.des.trim(), transportation:values.transportation,
      });
    } finally {
      pending.current = false;
    }
  }
  const field = (key, label, props) => <Field name={key} label={label} value={values[key]}
    onChange={e => update(key, e.target.value)} error={visibleError(key)} {...props} />;

  return <main className={styles.shell}>
    <div className={styles.card}>
      <aside className={styles.sidebar} aria-label="Forwarder setup overview">
        <Link href="/" className={styles.brand} aria-label="Melromin home">
          <Image src="/melromin-footer-white.png" width={1352} height={512} alt="Melromin Global Network" priority />
        </Link>
        <div className={styles.sidebarIntro}>
          <p className={styles.eyebrow}><span /> Forwarder onboarding</p>
          <p className={styles.sidebarTitle}>Set up your<br />company profile.</p>
        </div>
        <Progress current={step} reached={reached} onStep={move} loading={loading} />
        <div className={styles.sidebarArt} aria-hidden="true" />
        <a className={styles.credit} href="/melromin-v2/auth-footage-attribution.txt">Image credit</a>
      </aside>
      <section className={styles.content} aria-labelledby="forwarder-step-title">
        <Progress current={step} reached={reached} onStep={move} loading={loading} mobile />
        <div className={styles.head}>
          <div className={styles.stepHint}><StepIcon size={16} aria-hidden="true" /> Step {step+1} of {steps.length}</div>
          <h1 ref={title} tabIndex={-1} id="forwarder-step-title">{current.label}</h1>
          <p>{current.description}</p>
        </div>
        <form ref={form} onSubmit={submit} noValidate className={styles.form} aria-busy={loading}>
          <div className={styles.inputs}>
            {step === 0 && <>
              {field('companyname','Company name',{autoComplete:'organization',maxLength:200,placeholder:'e.g. Atlas Freight Ltd',required:true})}
              <Country value={values.selectedCounty} onChange={value => update('selectedCounty',value)} />
              {field('Phone','Company registration number',{placeholder:'e.g. 12345678',spellCheck:false,maxLength:120,required:true})}
              {field('Address','Company address',{multiline:true,rows:2,autoComplete:'street-address',maxLength:1000,placeholder:'Street address, city and postcode',required:true})}
            </>}
            {step === 1 && <>
              <fieldset className={styles.group}>
                <legend>Contact number</legend>
                <div className={styles.phoneGrid}>
                  {field('dial','Country code',{autoComplete:'tel-country-code',inputMode:'tel',type:'tel',placeholder:'+44',maxLength:4,required:true})}
                  {field('national','Phone number',{autoComplete:'tel-national',inputMode:'tel',type:'tel',placeholder:'7700 900123',required:true})}
                </div>
              </fieldset>
              {field('Ex','Years of experience',{inputMode:'numeric',maxLength:25,placeholder:'e.g. 12',required:true})}
              {field('des','Company description',{multiline:true,rows:3,maxLength:3000,placeholder:'Briefly describe your business and its specialisms.',required:true})}
            </>}
            {step === 2 && <fieldset className={styles.group} aria-describedby={visibleError('transportation') ? 'freight-error' : 'freight-count'}>
              <legend className="sr-only">Offered freight services</legend>
              <div className={styles.modes}>
                {modes.map(({label, value, icon:Icon}) => <label key={value} className={styles.mode}>
                  <input type="checkbox" name="transportation" value={value} checked={values.transportation.includes(value)}
                    onChange={() => switchMode(value)} aria-invalid={visibleError('transportation') ? true : undefined} />
                  <span className={styles.modeIcon}><Icon size={21} aria-hidden="true" /></span>
                  <strong>{label}</strong>
                  <span className={styles.tick} aria-hidden="true"><Check size={13} /></span>
                </label>)}
              </div>
              <p className={styles.count} id="freight-count" aria-live="polite">
                {values.transportation.length ? `${values.transportation.length} selected` : 'You can select more than one.'}
              </p>
              {visibleError('transportation') && <p className={styles.error} id="freight-error" role="alert">{visibleError('transportation')}</p>}
            </fieldset>}
            {saveError && step === 2 && <p role="alert" className={styles.saveError}>{saveError}</p>}
          </div>
          <div className={styles.actions}>
            {step > 0 && <button type="button" className={styles.back} onClick={() => move(step-1)} disabled={loading}>
              <ArrowLeft size={17} aria-hidden="true" /> Back
            </button>}
            <button type="submit" disabled={loading} className={styles.primary}>
              {loading ? 'Saving profile…' : step === 2 ? 'Complete Profile' : 'Continue'}
              {loading ? <LoaderCircle size={18} className={styles.spin} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
            </button>
          </div>
          <p className={styles.privacy}><ShieldCheck size={15} aria-hidden="true" /> Your contact and registration details aren’t listed in the directory.</p>
        </form>
      </section>
    </div>
  </main>;
}
