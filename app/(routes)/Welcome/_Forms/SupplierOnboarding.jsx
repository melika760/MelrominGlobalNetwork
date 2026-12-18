'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Building2, Check, ChevronsUpDown, Globe2, LoaderCircle, Phone, Plane, ShieldCheck, Ship, TrainFront, Truck } from 'lucide-react';
import { Countries } from '@/app/constants/constants';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import styles from './forwarderOnboarding.module.css';

const steps = [
  { title: 'Company details', short: 'Company', note: 'Your registered business', icon: Building2,
    description: 'Tell us about the company you ship for.' },
  { title: 'Contact details', short: 'Contact', note: 'How to reach your team', icon: Phone,
    description: 'Enter the numbers your company uses for freight enquiries.' },
  { title: 'Freight preferences', short: 'Freight', note: 'How you send cargo', icon: Globe2,
    description: 'Choose the modes you typically use. You can still create enquiries for any transport mode.' },
];
const modes = [
  { label: 'Air Freight', value: 'Air Freight', icon: Plane },
  { label: 'Sea Freight', value: 'Sea Freight', icon: Ship },
  { label: 'Rail Freight', value: 'Rail Freight', icon: TrainFront },
  { label: 'Road Freight', value: 'Overland Freight', icon: Truck },
];
const initial = { name: '', Address: '', country: null, companyRegistrationNumber: '', Phone: '', Mobile: '', transportationtype: [] };

function errorsFor(step, values) {
  const errors = {};
  if (step === 0) {
    if (!values.name.trim()) errors.name = 'Enter your company name.';
    if (!values.country) errors.country = 'Select your company’s country.';
    if (!values.Address.trim()) errors.Address = 'Enter your company address.';
  }
  if (step === 1) {
    // Keep the existing number length requirements and accept international formatting.
    if (values.Phone.trim().length < 11) errors.Phone = 'Enter your company phone number (at least 11 characters).';
    if (values.Mobile.trim().length < 11) errors.Mobile = 'Enter your mobile number (at least 11 characters).';
  }
  if (step === 2 && !values.transportationtype.length) errors.transportationtype = 'Select at least one transport mode.';
  return errors;
}

function Progress({ current, reached, onStep, disabled, mobile }) {
  return <nav aria-label="Supplier onboarding steps" className={mobile ? styles.mobileProgress : styles.desktopProgress}>
    <ol>{steps.map(({ title, short, note }, index) => (
      <li key={title} data-current={current === index} data-complete={current > index}>
        <button type="button" aria-current={current === index ? 'step' : undefined} aria-label={`Step ${index + 1}: ${title}`}
          onClick={() => onStep(index)} disabled={disabled || index > reached}>
          <span className={styles.stepNumber} aria-hidden="true">{current > index ? <Check size={15} /> : `0${index + 1}`}</span>
          <span className={styles.stepText}><strong>{mobile ? short : title}</strong>{!mobile && <small>{note}</small>}</span>
        </button>
      </li>
    ))}</ol>
  </nav>;
}

function Field({ name, label, error, value, onChange, multiline = false, ...props }) {
  const El = multiline ? 'textarea' : 'input';
  const id = `supplier-${name}`;
  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <El id={id} name={name} value={value} onChange={onChange} aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined} {...props} />
    {error && <p id={`${id}-error`} className={styles.error} role="alert">{error}</p>}
  </div>;
}

function Country({ value, onChange, error }) {
  const [open, setOpen] = useState(false);
  return <div className={styles.field}>
    <label htmlFor="supplier-country">Country</label>
    <span id="supplier-country-required" className="sr-only">Required</span>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" name="country" id="supplier-country" className={styles.countryTrigger}
          data-invalid={error ? 'true' : undefined}
          aria-describedby={error ? 'supplier-country-required supplier-country-error' : 'supplier-country-required'}
          aria-label={value ? `Country: ${value}` : 'Country: Choose a country'}>
          <Globe2 size={17} aria-hidden="true" />
          <span data-empty={!value}>{value || 'Choose a country'}</span>
          <ChevronsUpDown size={16} aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className={styles.countryMenu} aria-label="Choose a country"
        onFocusOutside={() => setOpen(false)}>
        <Command label="Search countries" loop>
          <CommandInput placeholder="Search countries…" autoComplete="off" />
          <CommandList>
            <CommandEmpty>No countries found.</CommandEmpty>
            {Countries.map(({ label, value: country }) => <CommandItem key={country} value={country}
              onSelect={() => { onChange(country); setOpen(false); }}>
              <span>{label}</span>{value === country && <Check size={15} aria-label="Current country" />}
            </CommandItem>)}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
    {error && <p id="supplier-country-error" className={styles.error} role="alert">{error}</p>}
  </div>;
}

export default function SupplierOnboarding({ onSave, saving, saveError }) {
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [values, setValues] = useState(initial);
  const [attempted, setAttempted] = useState({});
  const titleRef = useRef(null);
  const formRef = useRef(null);
  const focusTarget = useRef(null);
  const pending = useRef(false);
  const current = steps[step];
  const StepIcon = current.icon;
  const errors = errorsFor(step, values);
  const visibleError = key => attempted[step] ? errors[key] : undefined;

  function focusField(name) {
    formRef.current?.querySelector(`[name="${name}"]`)?.focus();
  }

  useEffect(() => {
    if (focusTarget.current === 'heading') titleRef.current?.focus();
    else if (focusTarget.current) focusField(focusTarget.current);
    focusTarget.current = null;
  }, [step]);

  function move(next, focus = 'heading') {
    if (next === step || saving || pending.current) return;
    focusTarget.current = focus;
    setStep(next);
  }

  function update(key, value) {
    setValues(old => ({ ...old, [key]: value }));
  }

  function toggleMode(value) {
    setValues(old => ({
      ...old,
      transportationtype: old.transportationtype.includes(value)
        ? old.transportationtype.filter(item => item !== value) : [...old.transportationtype, value],
    }));
  }

  async function submit(event) {
    event.preventDefault();
    if (saving || pending.current) return;
    setAttempted(old => ({ ...old, [step]: true }));
    const invalid = Object.keys(errors)[0];
    if (invalid) {
      requestAnimationFrame(() => focusField(invalid));
      return;
    }
    if (step < steps.length - 1) {
      setReached(old => Math.max(old, step + 1));
      move(step + 1);
      return;
    }
    for (const earlier of [0, 1]) {
      const invalidEarlier = Object.keys(errorsFor(earlier, values))[0];
      if (invalidEarlier) {
        setAttempted(old => ({ ...old, [earlier]: true }));
        move(earlier, invalidEarlier);
        return;
      }
    }

    pending.current = true;
    try {
      const { companyRegistrationNumber, ...details } = values;
      const registration = companyRegistrationNumber.trim();
      await onSave({ ...details, name: details.name.trim(), Address: details.Address.trim(),
        Phone: details.Phone.trim(), Mobile: details.Mobile.trim(),
        ...(registration ? { companyRegistrationNumber: registration } : {}),
      });
    } finally {
      pending.current = false;
    }
  }

  const field = (name, label, props) => <Field name={name} label={label} value={values[name]} error={visibleError(name)}
    onChange={e => update(name, e.target.value)} required {...props} />;

  return <main className={styles.shell}>
    <div className={styles.card}>
      <aside className={styles.sidebar} aria-label="Supplier setup overview">
        <Link href="/" className={styles.brand} aria-label="Melromin home">
          <Image src="/melromin-footer-white.png" width={1352} height={512} alt="Melromin Global Network" priority />
        </Link>
        <div className={styles.sidebarIntro}>
          <p className={styles.eyebrow}><span /> Supplier onboarding</p>
          <p className={styles.sidebarTitle}>Set up your<br />company profile.</p>
        </div>
        <Progress current={step} reached={reached} onStep={move} disabled={saving} />
        <div className={styles.sidebarArt} aria-hidden="true" />
        <a className={styles.credit} href="/melromin-v2/auth-footage-attribution.txt">Image credit</a>
      </aside>
      <section className={styles.content} aria-labelledby="supplier-step-title">
        <Progress current={step} reached={reached} onStep={move} disabled={saving} mobile />
        <div className={styles.head}>
          <div className={styles.stepHint}><StepIcon size={16} aria-hidden="true" /> Step {step + 1} of {steps.length}</div>
          <h1 ref={titleRef} tabIndex={-1} id="supplier-step-title">{current.title}</h1>
          <p>{current.description}</p>
        </div>
        <form ref={formRef} onSubmit={submit} noValidate className={styles.form} aria-busy={saving}>
          <div className={styles.inputs}>
            {step === 0 && <>
              {field('name', 'Company name', { autoComplete: 'organization', maxLength: 200, placeholder: 'e.g. Atlas Trading Ltd' })}
              <Country value={values.country} error={visibleError('country')} onChange={value => update('country', value)} />
              {field('companyRegistrationNumber', <>Company registration number <span className={styles.optional}>Optional</span></>, {
                required: false, autoCapitalize: 'off', autoComplete: 'off', spellCheck: false, maxLength: 120,
                placeholder: 'e.g. 01234567 or AB-01234',
              })}
              {field('Address', 'Company address', { multiline: true, rows: 2, autoComplete: 'street-address', maxLength: 1000, placeholder: 'Street address, city and postcode' })}
            </>}
            {step === 1 && <>
              {field('Phone', 'Company phone number', { type: 'tel', autoComplete: 'work tel', maxLength: 120, placeholder: '+44 20 7946 0123' })}
              {field('Mobile', 'Mobile number', { type: 'tel', autoComplete: 'mobile tel', maxLength: 120, placeholder: '+44 7700 900123' })}
            </>}
            {step === 2 && <fieldset className={styles.group} disabled={saving}
              aria-describedby={visibleError('transportationtype') ? 'supplier-freight-error' : 'supplier-freight-count'}>
              <legend className="sr-only">Preferred transport modes</legend>
              <div className={styles.modes}>
                {modes.map(({ label, value, icon: Icon }) => <label key={value} className={styles.mode}>
                  <input type="checkbox" name="transportationtype" value={value} checked={values.transportationtype.includes(value)}
                    onChange={() => toggleMode(value)} aria-invalid={visibleError('transportationtype') ? true : undefined} />
                  <span className={styles.modeIcon}><Icon size={21} aria-hidden="true" /></span>
                  <strong>{label}</strong><span className={styles.tick} aria-hidden="true"><Check size={13} /></span>
                </label>)}
              </div>
              <p className={styles.count} id="supplier-freight-count" aria-live="polite">
                {values.transportationtype.length ? `${values.transportationtype.length} selected` : 'You can select more than one.'}
              </p>
              {visibleError('transportationtype') && <p className={styles.error} id="supplier-freight-error" role="alert">{visibleError('transportationtype')}</p>}
            </fieldset>}
            {saveError && step === 2 && <p role="alert" className={styles.saveError}>{saveError}</p>}
          </div>
          <div className={styles.actions}>
            {step > 0 && <button type="button" className={styles.back} onClick={() => move(step - 1)} disabled={saving}>
              <ArrowLeft size={17} aria-hidden="true" /> Back
            </button>}
            <button type="submit" disabled={saving} className={styles.primary}>
              {saving ? 'Saving profile…' : step === 2 ? 'Complete Profile' : 'Continue'}
              {saving ? <LoaderCircle size={18} className={styles.spin} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
            </button>
          </div>
          <p className={styles.privacy}><ShieldCheck size={15} aria-hidden="true" /> Once submitted, company changes are reviewed by Melromin.</p>
        </form>
      </section>
    </div>
  </main>;
}
