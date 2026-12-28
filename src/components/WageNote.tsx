import { useState, type FormEvent } from 'react';
import { formatWon } from '../domain/format';
import styles from './ResultPanel.module.css';
import { t } from '../i18n';

interface Props {
  /** formatWorkTime 이 붙인 근무 조건. */
  note: string | undefined;
  wageKRW: number | null;
  onChange: (wageKRW: number | null) => void;
}

/** 노동시간을 무엇으로 셌는지 적고, 최저시급 대신 내 시급을 넣게 한다. */
export function WageNote({ note, wageKRW, onChange }: Props) {
  const [text, setText] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = Number(text);
    onChange(value > 0 ? value : null);
    setText(null);
  }

  if (text !== null) {
    return (
      <form className={styles.wageForm} onSubmit={submit}>
        <input
          className={`${styles.wageInput} tnum`}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="done"
          autoFocus
          aria-label={t('내 시급 (원)')}
          placeholder={t('한 시간에 얼마')}
          value={text && Number(text).toLocaleString('en-US')}
          onChange={(event) => setText(event.target.value.replace(/\D/g, '').slice(0, 9))}
          onKeyDown={(event) => event.key === 'Escape' && setText(null)}
        />
        <button type="submit" className={styles.wageDone}>
          {t('세기')}
        </button>
      </form>
    );
  }

  const basis = wageKRW === null ? t('최저시급으로') : t('시급 {0}으로', formatWon(wageKRW));
  return (
    <>
      {note ? `${note}, ${basis}` : basis}{' '}
      <button type="button" className={styles.wageButton} onClick={() => setText(wageKRW === null ? '' : String(wageKRW))}>
        {wageKRW === null ? t('내 시급으로 세기') : t('바꾸기')}
      </button>
      {wageKRW !== null ? (
        <>
          {' '}
          <button type="button" className={styles.wageButton} onClick={() => onChange(null)}>
            {t('최저시급으로 되돌리기')}
          </button>
        </>
      ) : null}
    </>
  );
}
