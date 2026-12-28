import { useEffect, useMemo, useReducer, useRef } from 'react';
import { toBigMacs } from './domain/bigmac';
import { popularItems } from './domain/catalog';
import { formatWon } from './domain/format';
import { bigMacPriceKRW, minimumWageKRW, resolveMarket } from './domain/market';
import type { CatalogItem, Market } from './domain/types';
import { altUnitCounts } from './domain/units';
import { isKept, parseKept, refreshKept, toggleKept, type Kept } from './domain/kept';
import { usePrices } from './hooks/usePrices';
import { useStored } from './hooks/useStored';
import { shareUrl as buildShareUrl, useUrlState } from './hooks/useUrlState';
import {
  PriceLookupError,
  lookupPrice,
  type LookupStage,
  type PriceLookupResult,
} from './services/priceLookup';
import { AmountInput } from './components/AmountInput';
import { AltUnits } from './components/AltUnits';
import { CatalogSearch } from './components/CatalogSearch';
import { EmptyState, type Example } from './components/EmptyState';
import { KeptList } from './components/KeptList';
import { LangSelect } from './components/LangSelect';
import { MarketPicker } from './components/MarketPicker';
import { PresetChips } from './components/PresetChips';
import { ResultPanel } from './components/ResultPanel';
import { ShareBar } from './components/ShareBar';
import { BurgerIcon } from './components/icons/BurgerIcon';
import { Hero } from './components/landing/Hero';
import { Marquee } from './components/landing/Marquee';
import { Nav } from './components/landing/Nav';
import { Story } from './components/landing/Story';
import { WorldBars } from './components/landing/WorldBars';
import styles from './App.module.css';
import { t } from './i18n';

interface State {
  /** 무엇의 가격인지. 직접 입력이면 빈 문자열. */
  subject: string;
  priceKRW: number | null;
  /** 어디서 온 가격인지. 직접 입력이면 null. */
  lookup: PriceLookupResult | null;
  /** 카탈로그에서 고른 항목 id. 칩 활성 표시에 쓴다. */
  pickedId: string | null;
  stage: LookupStage | null;
  failure: 'not_found' | 'unpriceable' | null;
  /** 비교 기준 나라 id. null이면 데이터의 기본 나라. */
  marketId: string | null;
}

type Action =
  | { type: 'amount'; priceKRW: number | null }
  | { type: 'pick'; item: CatalogItem }
  | { type: 'restore'; subject: string; priceKRW: number }
  | { type: 'market'; marketId: string }
  | { type: 'reset' }
  | { type: 'lookupStart' }
  | { type: 'lookupStage'; stage: LookupStage }
  | { type: 'lookupDone'; result: PriceLookupResult }
  | { type: 'lookupFail'; failure: 'not_found' | 'unpriceable' };

/**
 * 'none'이면 원격 조회 단계를 끈다. 미설정이면 같은 출처(`/api/…`).
 * 빌드 시점에 박히므로 런타임 분기는 없다.
 */
const API_BASE_URL: string | null =
  import.meta.env.VITE_API_BASE_URL === 'none'
    ? null
    : (import.meta.env.VITE_API_BASE_URL ?? '');

/** 빈 화면 시연에 쓸 항목. 크기가 와닿고 이름이 익숙한 쪽으로 골랐다. */
const EXAMPLE_ID = 'mac-mini';

const INITIAL: State = {
  subject: '',
  priceKRW: null,
  lookup: null,
  pickedId: null,
  stage: null,
  failure: null,
  marketId: null,
};

/** 저장해 둔 내 시급. 틀린 값이면 없는 것으로 본다. */
function parseWage(raw: string | null): number | null {
  const wage = Number(raw);
  return Number.isFinite(wage) && wage > 0 ? wage : null;
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    // 나라는 금액·항목과 다른 축이다. 다른 걸 눌렀다고 기준이 한국으로
    // 돌아가버리면, 나라를 바꿔놓고 이것저것 눌러보는 흐름이 끊긴다.
    case 'amount':
      return {
        ...INITIAL,
        marketId: state.marketId,
        subject: t('입력한 금액'),
        priceKRW: action.priceKRW,
      };

    case 'market':
      return { ...state, marketId: action.marketId };

    // 기준까지 되돌린다. "초기화"라는 말의 가장 곧은 뜻이고, 기준만 남기면
    // 왜 안 지워졌는지 되묻게 된다.
    case 'reset':
      return INITIAL;

    case 'pick':
      return {
        ...INITIAL,
        marketId: state.marketId,
        subject: action.item.name,
        priceKRW: action.item.priceKRW,
        pickedId: action.item.id,
        lookup: {
          priceKRW: action.item.priceKRW,
          label: action.item.name,
          source: 'catalog',
          confidence: action.item.uncertain ? 'estimated' : 'exact',
          note: action.item.priceNote,
        },
      };

    case 'restore':
      return {
        ...INITIAL,
        marketId: state.marketId,
        subject: action.subject || t('입력한 금액'),
        priceKRW: action.priceKRW,
      };

    case 'lookupStart':
      return { ...state, stage: 'catalog', failure: null };

    case 'lookupStage':
      return { ...state, stage: action.stage };

    case 'lookupDone':
      return {
        subject: action.result.label,
        priceKRW: action.result.priceKRW,
        lookup: action.result,
        pickedId: null,
        stage: null,
        failure: null,
        marketId: state.marketId,
      };

    case 'lookupFail':
      return { ...state, stage: null, failure: action.failure };
  }
}

export default function App() {
  const { data, origin, loading } = usePrices();
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const restored = useRef(false);
  const [savedKept, setKept] = useStored('macpermac:kept', parseKept);
  const [wageKRW, setWage] = useStored('macpermac:wage', parseWage);
  const panelRef = useRef<HTMLDivElement>(null);

  const market = resolveMarket(data.markets, state.marketId, data.defaultMarketId);
  const baseMarket = resolveMarket(data.markets, null, data.defaultMarketId);

  const { initial } = useUrlState({
    query: state.subject,
    priceKRW: state.priceKRW,
    // 기본 나라는 링크에 안 붙인다. 한국 링크가 굳이 ?m=KR을 달 이유가 없다.
    marketId: market.id === data.defaultMarketId ? null : market.id,
  });

  // ?q=&p= 로 들어온 상태를 한 번만 복원한다. 공유 링크로 온 사람은 이야기를
  // 처음부터 볼 이유가 없으니 곧장 계산 결과로 데려간다.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;

    if (initial.marketId) dispatch({ type: 'market', marketId: initial.marketId });

    let landed = false;
    if (initial.priceKRW !== null) {
      // 다른 언어로 보던 사람이 보낸 링크도 이쪽 언어의 이름으로 보여 준다
      const known = data.catalog.find((entry) => entry.aliases?.includes(initial.query));
      dispatch({
        type: 'restore',
        subject: known?.name ?? initial.query,
        priceKRW: initial.priceKRW,
      });
      landed = true;
    } else if (initial.query) {
      const item = data.catalog.find((entry) => entry.name === initial.query || entry.aliases?.includes(initial.query));
      if (item) {
        dispatch({ type: 'pick', item });
        landed = true;
      }
    }
    if (landed) {
      requestAnimationFrame(() => document.getElementById('calc')?.scrollIntoView());
    }
  }, [data.catalog, initial]);

  const chips = useMemo(() => popularItems(data.catalog), [data.catalog]);

  /*
   * 이야기 구간과 빈 결과 패널이 쓰는 예시. 값을 그때그때 계산하므로 가격이
   * 바뀌거나 나라·시절을 바꾸면 예시도 따라간다.
   */
  const example = useMemo<Example | null>(() => {
    const item =
      data.catalog.find((entry) => entry.id === EXAMPLE_ID) ?? data.catalog[0];
    if (!item) return null;
    return {
      item,
      result: toBigMacs(item.priceKRW, bigMacPriceKRW(market), {
        caloriesPerUnit: data.bigMac.caloriesPerUnit,
        heightCm: data.bigMac.heightCm,
        minimumWageKRW: minimumWageKRW(market),
      }),
    };
  }, [data, market]);

  const altUnits = useMemo(
    () =>
      state.priceKRW === null
        ? []
        : altUnitCounts(data.catalog, state.priceKRW, state.pickedId),
    [data.catalog, state.priceKRW, state.pickedId],
  );

  const result = useMemo(() => {
    if (state.priceKRW === null) return null;
    // 나라를 바꾸는 일은 이 두 인자를 바꿔 넣는 일에 지나지 않는다.
    // 열량·높이는 빅맥이라는 물건 자체의 성질이라 나라를 타지 않는다.
    return toBigMacs(state.priceKRW, bigMacPriceKRW(market), {
      caloriesPerUnit: data.bigMac.caloriesPerUnit,
      heightCm: data.bigMac.heightCm,
      minimumWageKRW: minimumWageKRW(market),
    });
  }, [state.priceKRW, data, market]);

  function scrollToCalc() {
    document.getElementById('calc')?.scrollIntoView({ behavior: 'smooth' });
  }

  /** 첫 화면에서 넣은 금액의 답으로 바로 간다. 긴 이야기를 훑고 지나가게 하지 않는다. */
  function jumpToResult() {
    requestAnimationFrame(() => {
      const narrow = window.matchMedia('(max-width: 54rem)').matches;
      const target = narrow ? panelRef.current : document.getElementById('calc');
      target?.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
  }

  /*
   * 좁은 화면에서는 결과가 입력 아래에 있다. 무언가 골랐는데 화면이 그대로면
   * 아무 일도 안 일어난 것처럼 보이므로, 결과가 화면 아래쪽에 있을 때만 끌어올린다.
   */
  function revealPanel() {
    requestAnimationFrame(() => {
      const el = panelRef.current;
      if (!el) return;
      if (el.getBoundingClientRect().top > window.innerHeight * 0.55) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  function pick(item: CatalogItem) {
    dispatch({ type: 'pick', item });
    revealPanel();
  }

  async function runLookup(query: string) {
    dispatch({ type: 'lookupStart' });
    revealPanel();
    try {
      const found = await lookupPrice(query, {
        catalog: data.catalog,
        apiBaseUrl: API_BASE_URL,
        onStage: (stage) => dispatch({ type: 'lookupStage', stage }),
      });
      dispatch({ type: 'lookupDone', result: found });
    } catch (error) {
      dispatch({
        type: 'lookupFail',
        failure: error instanceof PriceLookupError ? error.reason : 'not_found',
      });
    }
  }

  const badge =
    state.lookup?.source === 'estimate'
      ? t('추정치')
      : state.lookup?.source === 'shopping'
        ? t('쇼핑몰 최저가 기준')
        : undefined;

  const kept = useMemo(() => refreshKept(savedKept, data.catalog), [savedKept, data.catalog]);
  // 링크로 들어온 항목도 이름과 값이 같으면 카탈로그의 그 항목이다
  const current: Kept | null =
    state.priceKRW === null
      ? null
      : {
          id: state.pickedId ?? data.catalog.find((c) => c.name === state.subject && c.priceKRW === state.priceKRW)?.id ?? null,
          name: state.subject,
          priceKRW: state.priceKRW,
        };

  function pickKept(item: Kept) {
    const known = data.catalog.find((entry) => entry.id === item.id);
    if (known) pick(known);
    else {
      dispatch({ type: 'restore', subject: item.name, priceKRW: item.priceKRW });
      revealPanel();
    }
  }

  const selectMarket = (picked: Market) =>
    dispatch({ type: 'market', marketId: picked.id });

  const shown =
    result !== null && state.priceKRW !== null && state.stage === null
      ? { result, priceKRW: state.priceKRW }
      : null;

  return (
    <>
      <Nav
        trailing={
          <div className={styles.meta}>
            {origin === 'fallback' && !loading ? (
              <span className={styles.offline}>{t('오프라인')}</span>
            ) : null}
            <LangSelect className={styles.lang} />
            <MarketPicker
              markets={data.markets}
              selected={market}
              base={baseMarket}
              priceKRW={state.priceKRW}
              onSelect={selectMarket}
            />
          </div>
        }
      />

      <main id="top">
        <Hero
          bigMacPriceKRW={bigMacPriceKRW(market)}
          calories={data.bigMac.caloriesPerUnit}
          heightCm={data.bigMac.heightCm}
          onStart={(priceKRW) => {
            if (priceKRW !== null) dispatch({ type: 'amount', priceKRW });
            jumpToResult();
          }}
        />

        {example ? (
          <Story
            item={example.item}
            result={example.result}
            bigMacPriceKRW={bigMacPriceKRW(market)}
            wageKRW={minimumWageKRW(market)}
            burgerCm={data.bigMac.heightCm}
          />
        ) : null}

        <section id="calc" className={styles.calc} aria-labelledby="calc-title">
          <div className={styles.calcHead}>
            <h2 id="calc-title" className={styles.sectionTitle}>
              {t('이제 직접 넣어 보세요.')}
            </h2>
            <p className={styles.sectionLede}>
              {t('금액을 치거나, 이름으로 찾거나, 아래에서 하나 골라 보세요.')}
            </p>
          </div>

          <div className={styles.body}>
            <div className={styles.input}>
              <AmountInput
                value={state.priceKRW}
                onChange={(priceKRW) => dispatch({ type: 'amount', priceKRW })}
              />
              <CatalogSearch
                catalog={data.catalog}
                busy={state.stage !== null}
                onPick={pick}
                onLookup={runLookup}
              />
              <div className={styles.chipsGroup}>
                <p className={styles.sectionLabel}>{t('많이 눌러 보는 것')}</p>
                <PresetChips items={chips} activeId={state.pickedId} onPick={pick} />
              </div>
              <div className={styles.kept}>
                <KeptList
                  items={kept}
                  catalog={data.catalog}
                  bigMacPriceKRW={bigMacPriceKRW(market)}
                  isShown={(item) => current !== null && isKept([current], item)}
                  onPick={pickKept}
                  onRemove={(item) => setKept(toggleKept(kept, item))}
                  onClear={() => setKept([])}
                />
              </div>
            </div>

            <div ref={panelRef} className={styles.panel} data-filled={shown !== null}>
              {shown ? (
                <>
                  <ResultPanel
                    subject={state.subject}
                    priceKRW={shown.priceKRW}
                    bigMacPriceKRW={bigMacPriceKRW(market)}
                    result={shown.result}
                    lookup={state.lookup}
                    wageKRW={wageKRW}
                    onWage={setWage}
                    kept={current !== null && isKept(kept, current)}
                    onKeep={() => current && setKept(toggleKept(kept, current))}
                  />
                  <AltUnits
                    units={altUnits}
                    onPick={(id) => {
                      const item = data.catalog.find((entry) => entry.id === id);
                      if (item) dispatch({ type: 'pick', item });
                    }}
                  />
                  <ShareBar
                    subject={state.subject}
                    priceKRW={shown.priceKRW}
                    bigMacPriceKRW={bigMacPriceKRW(market)}
                    result={shown.result}
                    {...(badge ? { badge } : {})}
                    {...(market.id === data.defaultMarketId
                      ? {}
                      : { marketName: market.name })}
                    onReset={() => dispatch({ type: 'reset' })}
                    shareUrl={buildShareUrl({
                      query: state.subject,
                      priceKRW: shown.priceKRW,
                      marketId: market.id === data.defaultMarketId ? null : market.id,
                    })}
                  />
                </>
              ) : (
                <EmptyState
                  stage={state.stage}
                  failure={state.failure}
                  example={example}
                  onPickExample={pick}
                />
              )}
            </div>
          </div>
        </section>

        <Marquee
          items={data.catalog}
          onPick={(item) => {
            dispatch({ type: 'pick', item });
            scrollToCalc();
          }}
        />

        {state.priceKRW !== null || example ? (
          <WorldBars
            markets={data.markets}
            selected={market}
            subject={state.priceKRW !== null ? state.subject || t('입력한 금액') : example!.item.name}
            priceKRW={state.priceKRW ?? example!.item.priceKRW}
            onSelect={selectMarket}
          />
        ) : null}
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <p className={styles.footerBrand}>
            <BurgerIcon className={styles.footerMark} />
            {t('빅맥계산기')}
          </p>
          <p>{t('빅맥 가격 출처: {0}', market.source)}</p>
          <p>
            {t('노동시간은 {0} 최저시급 {1}을 기준으로 셉니다.', market.name, formatWon(Math.round(minimumWageKRW(market))))}
          </p>
          <p>{t('그림과 이름은 재미로 만든 것이며 어떤 회사와도 관계가 없습니다.')}</p>
        </div>
      </footer>
    </>
  );
}
