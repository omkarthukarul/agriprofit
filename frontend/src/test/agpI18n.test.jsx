import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import catalog from '../i18n/catalog.json';
import { AgpI18nProvider, AgpLanguageSelect, useAgpTranslation } from '../i18n/AgpI18n.jsx';
import { agpFormatDate } from '../utils/agpFormatters.js';

function Example() {
  const {t} = useAgpTranslation();
  return <><AgpLanguageSelect/><h1>{t('Farmer Dashboard')}</h1><time>{agpFormatDate('2026-01-15')}</time></>;
}

describe('AgriProfit language preferences', () => {
  afterEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'en';
  });

  it('keeps matching placeholders in Hindi and Marathi catalog entries', () => {
    const placeholders = (value) => [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
    for (const [source, translations] of Object.entries(catalog)) {
      expect(translations, source).toHaveLength(2);
      for (const translation of translations) {
        expect(translation.trim(), source).not.toBe('');
        expect(placeholders(translation), source).toEqual(placeholders(source));
      }
    }
  });

  it('switches and retains the locale, labels and date formatting across mounts', () => {
    const first = render(<AgpI18nProvider><Example/></AgpI18nProvider>);
    expect(screen.getByRole('heading')).toHaveTextContent('Farmer Dashboard');
    fireEvent.change(screen.getByRole('combobox'), { target:{value:'hi'} });
    expect(screen.getByRole('heading')).toHaveTextContent(catalog['Farmer Dashboard'][0]);
    expect(document.documentElement.lang).toBe('hi');
    expect(first.container.querySelector('time').textContent).toMatch(/[\u0900-\u097f]/);
    fireEvent.change(screen.getByRole('combobox'), { target:{value:'mr'} });
    first.unmount();

    render(<AgpI18nProvider><Example/></AgpI18nProvider>);
    expect(screen.getByRole('heading')).toHaveTextContent(catalog['Farmer Dashboard'][1]);
    expect(screen.getByRole('combobox')).toHaveValue('mr');
    expect(document.documentElement.lang).toBe('mr');
  });
});
