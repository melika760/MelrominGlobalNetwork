'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { enGB } from 'date-fns/locale';
import { ArrowLeft, ArrowRight, ArrowRightLeft, CalendarDays, Check, ChevronDown, ClipboardCheck, Globe2, LoaderCircle, Package, Plane, Route, Ship, TrainFront, Truck } from 'lucide-react';
import { Countries } from '@/app/constants/constants';
import { Calendar } from '@/components/ui/calendar';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cargoFields, deliveryFields, enquiryPayload, enquiryValueLabel, formErrors, formatDateInput, initialEnquiry, modes, parseDateInput, routeRequired } from './enquiryFormData';
import styles from './shippingForm.module.css';

const steps = [
  { title: 'Route', headline: 'Where is it going?', intro: 'Choose the country of origin and the destination for this shipment.', icon: Route },
  { title: 'Cargo', headline: 'What are you shipping?', intro: 'Describe the goods, their dimensions and how they need to be handled.', icon: Package },
  { title: 'Transport', headline: 'How should it travel?', intro: 'Choose the freight mode and any switch or transit requirements.', icon: Truck },
  { title: 'Delivery', headline: 'When is it needed?', intro: 'Add a delivery date and anything else the forwarder should know.', icon: CalendarDays },
  { title: 'Review', headline: 'Review your enquiry', intro: 'Check the details before you submit.', icon: ClipboardCheck },
];
const modeIcons = { Air: Plane, Sea: Ship, Rail: TrainFront, Overland: Truck };
const dateErrorIdSuffix = '-date-error';

function Country({ name, label, value, onChange, required, error }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const hasValue = typeof value === 'string' && !!value.trim();
  const display = hasValue ? Countries.find(item => item.value === value)?.label || value : 'Choose a country';
  return <div className={styles.field}>
    <label htmlFor={id}>{label} <span id={id + '-requirement'} className={styles.optional}>{required ? 'Required' : 'Optional'}</span></label>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" id={id} name={name} className={styles.country} aria-label={`${label}: ${display}`}
          data-invalid={error ? true : undefined} aria-describedby={id + '-requirement' + (error ? ' ' + id + '-error' : '')}>
          <Globe2 size={17} aria-hidden="true" /><span data-empty={!hasValue}>{display}</span><ChevronDown size={16} aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className={styles.countryMenu} aria-label={`Choose ${label.toLowerCase()} country`}
        onFocusOutside={() => setOpen(false)}>
        <Command label={`Search ${label.toLowerCase()} countries`} loop>
          <CommandInput placeholder="Search countries…" autoComplete="off" />
          <CommandList>
            <CommandEmpty>No countries found.</CommandEmpty>
            {hasValue && <CommandItem value="Clear selection" onSelect={() => {onChange(null); setOpen(false);}}>Clear selection</CommandItem>}
            {Countries.map(({ label: itemLabel, value: itemValue }) => <CommandItem key={itemValue} value={itemValue}
              onSelect={() => {onChange(itemValue); setOpen(false);}}>
              <span>{itemLabel}</span>{value === itemValue && <Check size={15} aria-label="Current selection" />}
            </CommandItem>)}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
    {error && <p className={styles.fieldError} id={id + '-error'} role="alert">{error}</p>}
  </div>;
}

function Field({ name, label, placeholder, value, onChange, onBlur, error, multiline, required }) {
  const id = useId();
  const Element = multiline ? 'textarea' : 'input';
  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <Element id={id} name={name} placeholder={placeholder} value={value} onChange={onChange} onBlur={onBlur}
      aria-invalid={error ? true : undefined} aria-describedby={error ? id + '-error' : undefined}
      {...(multiline ? {rows: 3} : {type: 'text'})} required={required} />
    {error && <p className={styles.fieldError} id={id + '-error'} role="alert">{error}</p>}
  </div>;
}

function DateField({ value, onChange, onBlur, error, preserved }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const iso = parseDateInput(value);
  const selected = iso ? new Date(iso + 'T12:00:00') : undefined;
  return <div className={styles.field}>
    <label htmlFor={id}>Delivery date <span className={styles.optional}>Optional</span></label>
    <div className={styles.dateControl}>
      <input id={id} name="date" type="text" inputMode="numeric" placeholder="DD/MM/YYYY" autoComplete="off" value={value}
        onChange={e => onChange(e.target.value)} onBlur={() => {onChange(formatDateInput(value)); onBlur();}}
        aria-invalid={error ? true : undefined} aria-describedby={id + (error ? dateErrorIdSuffix : '-date-help')} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" className={styles.iconButton} aria-label="Open delivery calendar"><CalendarDays size={19} aria-hidden="true" /></button>
        </PopoverTrigger>
        <PopoverContent align="end" sideOffset={6} className={styles.dateMenu} aria-label="Delivery date calendar">
          <Calendar mode="single" selected={selected} defaultMonth={selected} locale={enGB} showOutsideDays={false} autoFocus
            onSelect={date => {
              const label = date ? [date.getDate(), date.getMonth() + 1, date.getFullYear()].map(number => String(number).padStart(2, '0')).join('/') : '';
              onChange(label);
              setOpen(false);
            }} />
        </PopoverContent>
      </Popover>
    </div>
    {error
      ? <p className={styles.fieldError} id={id + dateErrorIdSuffix} role="alert">{error}</p>
      : <p className={styles.hint} id={id + '-date-help'}>{preserved
        ? 'The saved date is in an older format and will be kept unless you enter a new date.'
        : 'Use DD/MM/YYYY, or choose a day in the calendar.'}</p>}
  </div>;
}

function TransportModes({ value, onChange }) {
  return <fieldset className={styles.group}>
    <legend>Freight mode</legend>
    <div className={styles.modes}>
      {modes.map(({ label, value: item }) => {
        const Icon = modeIcons[item];
        return <label key={item} className={styles.mode}>
          <input type="radio" name="transportation" value={item} checked={item === value} onChange={() => onChange(item)} />
          <span className={styles.modeIcon}><Icon size={18} aria-hidden="true" /></span>
          <strong>{label}</strong><span className={styles.mark} aria-hidden="true"><Check size={12} /></span>
        </label>;
      })}
    </div>
    {value && !modes.some(option => option.value === value) && <p className={styles.hint}>Existing mode: {enquiryValueLabel(value)}. Choose an option above to replace it.</p>}
  </fieldset>;
}

function YesNo({ name, label, value, onChange, hintId }) {
  return <fieldset className={styles.group} aria-describedby={hintId}>
    <legend>{label}</legend>
    <div className={styles.binary}>
      {['No', 'Yes'].map(item => <label key={item} className={styles.binaryChoice}>
        <input type="radio" name={name} checked={value === item} value={item} onChange={() => onChange(item)} />
        <span>{item}</span>
      </label>)}
    </div>
    {value && !['No','Yes'].includes(value) && <p className={styles.hint}>Existing selection: {enquiryValueLabel(value)}.</p>}
  </fieldset>;
}

function Review({ values, onStep, legacyDate }) {
  const sections = [
    [['Origin', values.selectedCounty], ['Destination', values.destination]],
    cargoFields.map(({ name, label }) => [label, values[name]]),
    [
      ['Freight mode', modes.find(mode => mode.value === values.transportation)?.label ?? values.transportation],
      ['Switch', values.Switch], ['Transit', values.transit],
    ],
    [['Delivery date', legacyDate ? 'Existing date retained' : formatDateInput(values.date)],
      ...deliveryFields.map(({ name, label }) => [label, values[name]])],
  ];
  return <div className={styles.review}>
    {sections.map((rows, index) => <section className={styles.reviewSection} key={steps[index].title} aria-label={steps[index].title + ' summary'}>
      <header><h3>{steps[index].title}</h3>
        <button type="button" className={styles.edit} onClick={() => onStep(index)} aria-label={`Edit ${steps[index].title.toLowerCase()}`}>Edit</button>
      </header>
      <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{enquiryValueLabel(value)}</dd></div>)}</dl>
    </section>)}
  </div>;
}

export default function Shippingform({ onAdd, loading, initialValues, mode = 'create', onCancel, error }) {
  const editing = mode === 'edit';
  const [initial] = useState(() => initialEnquiry(initialValues));
  const [values, setValues] = useState(initial);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [attempted, setAttempted] = useState({});
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState('');
  const pending = useRef(false);
  const focus = useRef(null);
  const title = useRef(null);
  const form = useRef(null);
  const id = useId();
  const working = Boolean(loading || busy);
  const current = steps[step];
  const Icon = current.icon;
  const unchangedLegacy = editing ? initial : undefined;
  const errors = formErrors(step, values, unchangedLegacy);
  const legacyDate = Boolean(initialValues?.date && !initial.date && !values.date);

  function focusField(name) {
    form.current?.elements.namedItem(name)?.focus?.();
  }

  useEffect(() => {
    if (focus.current === 'heading') title.current?.focus();
    else if (focus.current) focusField(focus.current);
    focus.current = null;
  }, [step]);

  function update(name, value) {
    setValues(previous => ({ ...previous, [name]: value }));
    if (saveError) setSaveError('');
  }

  function touch(name) {
    setAttempted(previous => previous[name] ? previous : { ...previous, [name]: true });
  }

  function go(next, focusTarget = 'heading') {
    if (next === step || working || pending.current) return;
    focus.current = focusTarget;
    setStep(next);
  }

  async function submit(event) {
    event.preventDefault();
    if (working || pending.current) return;
    const badFields = Object.keys(errors);
    if (badFields.length) {
      setAttempted(previous => ({ ...previous, ...Object.fromEntries(badFields.map(name => [name,true])) }));
      focusField(badFields[0]);
      return;
    }
    if (step < steps.length - 1) {
      setReached(previous => Math.max(previous, step + 1));
      go(step + 1);
      return;
    }
    for (const previous of [0, 1, 3]) {
      const invalid = Object.keys(formErrors(previous, values, unchangedLegacy));
      if (invalid.length) {
        setAttempted(old => ({ ...old, ...Object.fromEntries(invalid.map(name => [name,true])) }));
        go(previous, invalid[0]);
        return;
      }
    }
    pending.current = true;
    setBusy(true);
    setSaveError('');
    try {
      const result = await onAdd(enquiryPayload(values, initialValues, initial));
      if (result === false) setSaveError('We couldn’t save this enquiry. Your entries are still here. Please try again.');
    } catch {
      setSaveError('We couldn’t save this enquiry. Your entries are still here. Please try again.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function showField(field, multiline = false) {
    return <Field key={field.name} {...field} value={values[field.name]} onChange={e => update(field.name, e.target.value)}
      onBlur={() => touch(field.name)} error={attempted[field.name] ? errors[field.name] : undefined} multiline={multiline}
      required={!editing || Boolean(initial[field.name].trim()) || values[field.name] !== initial[field.name]} />;
  }

  return <section className={styles.builder} aria-labelledby={id + '-builder-title'}>
    <header className={styles.topline}>
      <div><p className={styles.kicker}><span /> Enquiry builder</p><h2 id={id + '-builder-title'}>{editing ? 'Edit freight enquiry' : 'New freight enquiry'}</h2></div>
      <span className={styles.stepCount} aria-hidden="true">Step {step + 1} of {steps.length}</span>
    </header>
    <nav aria-label="Enquiry steps" className={styles.progress}>
      <ol>{steps.map(({ title }, index) => <li key={title} data-current={index === step} data-complete={index < step}>
        <button type="button" aria-current={index === step ? 'step' : undefined} aria-label={`Step ${index + 1}: ${title}`}
          onClick={() => go(index)} disabled={working || index > reached}>
          <span className={styles.number} aria-hidden="true">{index < step ? <Check size={13} /> : String(index + 1).padStart(2,'0')}</span>
          <span>{title}</span>
        </button>
      </li>)}</ol>
    </nav>

    <form onSubmit={submit} noValidate ref={form} className={styles.form} aria-busy={working}>
      <header className={styles.heading}>
        <span className={styles.headingIcon}><Icon size={22} aria-hidden="true" /></span>
        <div><h3 tabIndex={-1} ref={title}>{current.headline}</h3><p>{current.intro}</p></div>
      </header>
      {step === 0 && <div className={styles.routeForm}>
        <Country name="selectedCounty" label="Origin" value={values.selectedCounty} onChange={value => update('selectedCounty', value)}
          required={routeRequired('selectedCounty', values, unchangedLegacy)} error={attempted.selectedCounty ? errors.selectedCounty : undefined} />
        <ArrowRightLeft size={17} className={styles.routeIcon} aria-hidden="true" />
        <Country name="destination" label="Destination" value={values.destination} onChange={value => update('destination', value)}
          required={routeRequired('destination', values, unchangedLegacy)} error={attempted.destination ? errors.destination : undefined} />
      </div>}
      {step === 1 && <div className={styles.grid}>{cargoFields.map(field => showField(field))}</div>}
      {step === 2 && <div className={styles.stack}>
        <TransportModes value={values.transportation} onChange={value => update('transportation', value)} />
        <div className={styles.stack}>
          <p className={styles.hint} id={id + '-transport-help'}>If you select Yes, add the details in Notes so your forwarder knows what to arrange.</p>
          <div className={styles.grid}>
            <YesNo label="Switch" name="Switch" value={values.Switch} onChange={value => update('Switch', value)} hintId={id + '-transport-help'} />
            <YesNo label="Transit" name="transit" value={values.transit} onChange={value => update('transit', value)} hintId={id + '-transport-help'} />
          </div>
        </div>
      </div>}
      {step === 3 && <div className={styles.stack}>
        <DateField value={values.date} onChange={value => update('date', value)} onBlur={() => touch('date')}
          error={attempted.date ? errors.date : undefined} preserved={legacyDate} />
        {deliveryFields.map(field => showField(field, true))}
      </div>}
      {step === 4 && <Review values={values} onStep={go} legacyDate={legacyDate} />}
      {step === steps.length - 1 && (error || saveError) && <p className={styles.saveError} role="alert">{error || saveError}</p>}
      <div className={styles.actions}>
        {onCancel && <button type="button" className={styles.cancel} disabled={working} onClick={onCancel}>Cancel</button>}
        {step > 0 && <button type="button" className={styles.back} disabled={working} onClick={() => go(step - 1)}>
          <ArrowLeft size={16} aria-hidden="true" /> Back
        </button>}
        <button type="submit" className={styles.primary} disabled={working}>
          {working ? 'Saving…' : step < steps.length - 1 ? 'Continue' : editing ? 'Save changes' : 'Submit enquiry'}
          {working ? <LoaderCircle size={17} className={styles.spinner} aria-hidden="true" /> : <ArrowRight size={17} aria-hidden="true" />}
        </button>
      </div>
    </form>
  </section>;
}
