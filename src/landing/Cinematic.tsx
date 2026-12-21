import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Clock, Globe, Pause, Play, RotateCcw, Users } from 'lucide-react';
import type { Language } from '../types';
import { INITIAL_RECIPES } from '../data/recipes';
import { PwaInstallMenuAction } from '../components/PwaInstallMenuAction';
import { LandingActions } from '../components/LandingActions';
import './cinematic.css';

const posterFirstQuery = '(max-width: 820px), (orientation: portrait), (hover: none) and (pointer: coarse)';

function useMediaMatch(condition: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(condition).matches);
  useEffect(() => {
    const query = window.matchMedia(condition);
    const sync = () => setMatches(query.matches);
    query.addEventListener('change', sync);
    sync();
    return () => query.removeEventListener('change', sync);
  }, [condition]);
  return matches;
}

export const scenes = [
  { id: 'egypt-macarona-beamel', ar: 'مكرونة بالبشاميل', en: 'Béchamel pasta',
    clip: new URL('./assembly.mp4', import.meta.url).href, poster: new URL('./finished.jpg', import.meta.url).href },
  { id: 'egypt-koshary', ar: 'كشري', en: 'Koshary',
    clip: new URL('./koshary.mp4', import.meta.url).href, poster: new URL('./koshary.jpg', import.meta.url).href },
  { id: 'palestine-maqluba', ar: 'مقلوبة', en: 'Maqluba',
    clip: new URL('./maqluba.mp4', import.meta.url).href, poster: new URL('./maqluba.jpg', import.meta.url).href },
].map(scene => ({ ...scene, recipe: INITIAL_RECIPES.find(r => r.id === scene.id)! }));

export type LandingProps = {
  language: Language;
  onLanguageChange: (language: Language) => void;
  onEnterDashboard: () => void;
};

export default function Cinematic({ language, onLanguageChange, onEnterDashboard }: LandingProps) {
  const ar = language === 'ar';
  const [index, select] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const reducedMotion = useMediaMatch('(prefers-reduced-motion: reduce)');
  const scene = scenes[index];
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [finished, setFinished] = useState<string[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const posterFirst = useMediaMatch(posterFirstQuery);
  const [requestedClip, setRequestedClip] = useState<string | null>(null);
  const available = !reducedMotion && !failed.includes(scene.clip);
  const awaitingPlay = posterFirst && requestedClip !== scene.clip;
  const showVideo = available && !awaitingPlay && !finished.includes(scene.clip);
  const Control = awaitingPlay ? Play : !showVideo ? RotateCcw : paused ? Play : Pause;
  const controlLabel = awaitingPlay ? (ar ? 'تشغيل الحركة' : 'Play animation') : !showVideo ? (ar ? 'إعادة الحركة' : 'Replay animation')
    : paused ? (ar ? 'استكمال الحركة' : 'Resume animation') : (ar ? 'إيقاف مؤقت' : 'Pause animation');
  useEffect(() => {
    const player = video.current;
    if (!player) return;
    if (paused) {
      player.pause();
      return;
    }
    const fallback = () => {
      if (player === video.current) setFailed(previous => [...previous, scene.clip]);
    };
    let timeout: number;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearTimeout(timeout);
      if (!entry.isIntersecting) {
        player.pause();
        return;
      }
      timeout = window.setTimeout(() => { if (!player.currentTime) fallback(); }, 9000);
      player.play().catch(error => {
        if (error.name !== 'AbortError') fallback();
      });
    });
    observer.observe(player);
    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, [scene, showVideo, paused]);
  useEffect(() => {
    const container = track.current!;
    const hero = stage.current!;
    const sync = () => {
      const travel = container.offsetHeight - hero.offsetHeight;
      if (travel <= 0) return;
      const progress = Math.max(0, Math.min(1, -container.getBoundingClientRect().top / travel));
      select(Math.round(progress * (scenes.length - 1)));
    };
    const observer = new ResizeObserver(sync);
    observer.observe(container);
    window.addEventListener('scroll', sync, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', sync);
    };
  }, []);
  const touch = useRef({ x: 0, y: 0 });
  const { recipe } = scene;
  const Arrow = ar ? ArrowLeft : ArrowRight;
  const go = (next: number) => {
    if (next < 0 || next >= scenes.length) return;
    select(next);
    const container = track.current!;
    const travel = container.offsetHeight - stage.current!.offsetHeight;
    if (travel > 0) window.scrollBy({ top: container.getBoundingClientRect().top + travel * next / (scenes.length - 1), behavior: 'instant' });
  };
  const [title, accent, summary] = (ar ? [
    ['كل يوم أكلة من بيتنا.', 'وأسبوعك على ذوقك.', 'وصفات عربية بخطوات واضحة، وجدول لعيلتك، وقائمة تسوّق واحدة.'],
    ['هناكل إيه بكرة؟', 'رتّبها من النهارده.', 'اختار أكلات الأسبوع وحدّد عدد الأفراد لكل وجبة. وجبة تحسب لك المقادير.'],
    ['مشوار واحد للسوق.', 'وقايمة على قدّك.', 'وجبة تجمع طلبات الأسبوع وتخصم اللي عندك في المطبخ، عشان تشتري الناقص بس.'],
  ] : [
    ['A taste of home.', 'A week your way.', 'Explore Arab recipes, plan family meals and get one shopping list for the week.'],
    ['What’s for dinner?', 'Plan it together.', 'Choose meals for the week. Set the servings for each dish and Wajba adjusts the quantities.'],
    ['One grocery run.', 'Just what you need.', 'Wajba combines your ingredients and subtracts what’s already in your pantry.'],
  ])[index];

  return <div className="cine-track" ref={track}><div className="cinema" ref={stage} dir={ar ? 'rtl' : 'ltr'} lang={language}
    onTouchStart={e => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
    onTouchEnd={e => {
      const dx = touch.current.x - e.changedTouches[0].clientX;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(touch.current.y - e.changedTouches[0].clientY)) go(index + Math.sign(dx) * (ar ? -1 : 1));
    }}
    onKeyDown={e => {
      if (!(e.target instanceof HTMLButtonElement) || !e.target.closest('.cinema nav')) return;
      const direction = ar ? -1 : 1;
      const delta = { ArrowDown: 1, ArrowUp: -1, ArrowRight: direction, ArrowLeft: -direction }[e.key];
      if (delta && scenes[index + delta]) {
        e.preventDefault();
        go(index + delta);
        stage.current?.querySelectorAll<HTMLButtonElement>('nav button')[index + delta].focus({ preventScroll: true });
      }
    }}>
    <header>
      <button onClick={onEnterDashboard} className="cine-logo"><img src="/wajba-logo.png" alt="" />{ar ? 'وجبة' : 'WAJBA'}</button>
      <div className="cine-tools">
        <a href="#wajba-features">{ar ? 'جرّب وجبة' : 'Try Wajba'}</a>
        <a href="#ramadan">{ar ? 'رمضان' : 'Ramadan'}</a>
        <PwaInstallMenuAction language={language} dark />
        <button onClick={() => onLanguageChange(ar ? 'en' : 'ar')}><Globe size={17}/>{ar ? 'EN' : 'عربي'}</button>
      </div>
    </header>
    <nav aria-label={ar ? 'اختار وصفة' : 'Choose a recipe'}>
      {scenes.map((dish, i) => <button key={dish.id} aria-pressed={i === index} onClick={() => go(i)}>{dish[language]}</button>)}
      <i style={{ transform: `translateX(${(ar ? -1 : 1) * index * 100}%)` }} />
    </nav>
    <div className="cine-body">
      <section>
        <p className="cine-label">{ar ? 'مخطط الوجبات العائلي' : 'Family meal planner'}</p>
        <h1 key={scene.id}>{title}<br/><em>{accent}</em></h1>
        <p key={scene.clip} className="cine-summary">{summary}</p>
        <LandingActions language={language} onEnterDashboard={onEnterDashboard} />
      </section>
      <figure key={scene.id} aria-live="polite">
        <div className="cine-frame">
          <div className="cine-stack" aria-hidden="true" style={{ backgroundImage: `url("${scene.poster}")` }}>
            {showVideo && <video ref={video} muted playsInline preload="none"
              poster={scene.poster} src={scene.clip} onEnded={() => setFinished(previous => [...previous, scene.clip])} />}
          </div>
        </div>
        <figcaption>
          <a href={`/recipes/${recipe.id}`}>{scene[language]} <Arrow size={16}/></a>
          <span><Clock size={15}/>{recipe.prepTimeMinutes + recipe.cookTimeMinutes} {ar ? 'دقيقة' : 'min'}</span>
          <span><Users size={15}/>{recipe.servings} {ar ? 'أفراد' : 'servings'}</span>
          {available && <button className="cine-replay" aria-label={controlLabel} onClick={() => {
            if (showVideo) setPaused(!paused);
            else {
              setRequestedClip(scene.clip);
              setPaused(false);
              setFinished(previous => previous.filter(clip => clip !== scene.clip));
            }
          }}><Control size={17}/></button>}
        </figcaption>
      </figure>
    </div>
    <footer>
      <span dir="ltr">0{index + 1} <b/> 03</span>
      {index < scenes.length - 1 ? <button onClick={() => go(index + 1)}>{ar ? 'الوصفة التالية' : 'Next recipe'}<ChevronDown size={18}/></button>
        : <a href="#wajba-features">{ar ? 'جرّب وجبة' : 'Try Wajba'}<ChevronDown size={18}/></a>}
    </footer>
  </div></div>;
}
