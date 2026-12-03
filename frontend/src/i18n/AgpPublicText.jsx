import { useRef, useState } from 'react';
import { Languages } from 'lucide-react';
import { useAgpTranslation } from './AgpI18n.jsx';

const languageNames = { en: 'English', hi: 'हिन्दी', mr: 'मराठी' };

// Render only public, human-authored copy here. Names of people, identifiers,
// credentials and private account or logistics fields should stay verbatim.
export function AgpPublicText({ text, sourceLanguage = 'en' }) {
  const { language, t } = useAgpTranslation();
  const [result, setResult] = useState(null);
  const request = useRef(0);
  const input = typeof text === 'string' ? text.trim() : '';
  const current = result?.text === input && result.language === language ? result : null;
  if (!input || sourceLanguage === language || typeof globalThis.Translator?.create !== 'function') {
    return text;
  }

  async function translate() {
    const id = ++request.current;
    setResult({ text: input, language, status: 'pending' });
    let translator;
    try {
      const options = { sourceLanguage, targetLanguage: language };
      const translatorApi = globalThis.Translator;
      if (await translatorApi.availability(options) === 'unavailable') throw new Error();
      translator = await translatorApi.create(options);
      const translated = await translator.translate(input);
      if (request.current === id) setResult({ text: input, language, status: 'done', translated });
    } catch {
      if (request.current === id) setResult({ text: input, language, status: 'unavailable' });
    } finally {
      translator?.destroy();
    }
  }

  return (
    <>
      <span lang={current?.status === 'done' ? language : sourceLanguage}>
        {current?.translated || text}
      </span>
      {' '}
      {current?.status === 'unavailable' ? (
        <span role="status" className="text-xs text-on-surface-muted">{t('Translation is unavailable on this device.')}</span>
      ) : (
        <button
          type="button"
          className="inline-flex items-center gap-1 min-h-[44px] rounded px-1 text-xs underline text-primary disabled:no-underline"
          disabled={current?.status === 'pending'}
          onClick={current?.status === 'done' ? () => setResult(null) : translate}
        >
          <Languages className="w-3.5 h-3.5" aria-hidden="true" />
          {current?.status === 'pending'
            ? t('Translating…')
            : current?.status === 'done' ? t('Show original') : t('Translate to {language}', { language: languageNames[language] })}
        </button>
      )}
    </>
  );
}
