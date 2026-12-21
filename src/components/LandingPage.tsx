import { useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Minus, Moon, Plus } from 'lucide-react';
import Cinematic, { scenes, type LandingProps } from '../landing/Cinematic';
import { INITIAL_RECIPES } from '../data/recipes';
import { FEATURE_FLAGS } from '../config/features';
import { LandingActions } from './LandingActions';
import StandaloneVisitorCounter from './StandaloneVisitorCounter';

const ramadan = [
  { id: 'gulf-kabsa', ar: 'الإفطار', en: 'Iftar' },
  { id: 'ramadan-kunafa-ashta', ar: 'الحلو', en: 'Dessert' },
  { id: 'egypt-ful-medames', ar: 'السحور', en: 'Suhoor' },
].map(slot => ({ ...slot, recipe: INITIAL_RECIPES.find(r => r.id === slot.id)! }));

export function LandingPage(props: LandingProps) {
  const { language, onEnterDashboard } = props;
  const ar = language === 'ar';
  const Arrow = ar ? ArrowLeft : ArrowRight;
  const [day, setDay] = useState(0);
  const [servings, setServings] = useState(4);
  const [meal, setMeal] = useState(0);
  const { recipe } = scenes[day];
  const special = ramadan[meal].recipe;
  const days = ar ? ['الجمعة', 'السبت', 'الأحد'] : ['Friday', 'Saturday', 'Sunday'];

  return <main id="wajba-home" className="wajba-home" lang={language} dir={ar ? 'rtl' : 'ltr'}>
    <Cinematic {...props} />
    <section id="wajba-features" className="home-spread">
      <div>
        <p className="cine-label">{ar ? 'جرّب جدول الأسبوع' : 'Try a sample meal plan'}</p>
        <h2>{ar ? 'كام واحد على السفرة؟' : 'How many for dinner?'}</h2>
        <p>{ar ? 'اختار يوم وغيّر عدد الأفراد. شوف المقادير بتتغيّر في قائمة التسوّق، وعلّم على اللي عندك.' : 'Pick a day and change the servings. Watch your shopping list adjust, then check off what you have.'}</p>
        <div className="home-options">
          {days.map((name, i) => <button key={i} aria-pressed={day === i} onClick={() => setDay(i)}>{name}</button>)}
        </div>
        <div className="home-portions">
          {ar ? 'عدد الأفراد' : 'Servings'}
          <div dir="ltr">
            <button disabled={servings <= 1} aria-label={ar ? 'تقليل العدد' : 'Fewer servings'} onClick={() => setServings(servings - 1)}><Minus size={16}/></button>
            <output>{servings}</output>
            <button disabled={servings >= 20} aria-label={ar ? 'زيادة العدد' : 'More servings'} onClick={() => setServings(servings + 1)}><Plus size={16}/></button>
          </div>
        </div>
        {recipe.ingredients.slice(0, 4).map(item => <label key={item.id}>
          <input type="checkbox" />
          <span>{ar ? item.nameAr : item.nameEn}</span>
          <b>{Math.round(item.amount * servings / recipe.servings * 10) / 10} {ar ? item.unitAr : item.unitEn}</b>
        </label>)}
      </div>
      <a className="home-photo" href={`/recipes/${recipe.id}`}>
        <img key={recipe.id} src={recipe.image} alt="" loading="lazy" />
        <span>{scenes[day][language]}<Arrow /></span>
      </a>
    </section>
    <section id="ramadan" className="home-spread">
      <div>
        <p className="cine-label"><Moon size={18}/>{ar ? 'وضع رمضان' : 'Ramadan mode'}</p>
        <h2>{ar ? 'من الفطار للسحور.' : 'From iftar to suhoor.'}</h2>
        <p>{ar ? 'فعّل وضع رمضان من الإعدادات عشان تخصّص جدولك للفطار والحلو والسحور. جرّب وصفة لكل وقت.' : 'Turn on Ramadan mode in Settings to plan iftar, dessert and suhoor. Explore a recipe for each meal.'}</p>
        <div className="home-options">
          {ramadan.map((slot, i) => <button key={slot.id} aria-pressed={meal === i} onClick={() => setMeal(i)}>{slot[language]}</button>)}
        </div>
      </div>
      <a className="home-photo" href={`/recipes/${special.id}`}>
        <img key={special.id} src={special.image} alt="" loading="lazy" />
        <span>{ar ? special.titleAr : special.titleEn}<Arrow /></span>
      </a>
    </section>
    <section className="home-start">
      <h2>{ar ? 'نخطّط لأسبوعك؟' : 'Ready to plan your week?'}</h2>
      <p>{ar ? 'ابدأ كضيف من غير حساب، أو سجّل دخولك عشان تحفظ نسخة من خطتك.' : 'Start as a guest or sign in to back up your plan.'}</p>
      <LandingActions language={language} onEnterDashboard={onEnterDashboard} />
    </section>
    <footer className="home-footer">
      <span>© 2026 {ar ? 'وجبة' : 'Wajba'}</span>
      {FEATURE_FLAGS.visitorCounter && <StandaloneVisitorCounter />}
      <nav aria-label={ar ? 'روابط وجبة' : 'Wajba links'}>
        <a href="/recipes">{ar ? 'دليل الوصفات' : 'Recipe library'}</a>
        <a href="/seasons">{ar ? 'دليل المواسم' : 'Seasonal produce guide'}</a>
        <a href="/privacy.html">{ar ? 'سياسة الخصوصية' : 'Privacy policy'}</a>
        <a href="/terms">{ar ? 'شروط الاستخدام' : 'Terms of use'}</a>
      </nav>
      <a href="#wajba-home">{ar ? 'أول الصفحة' : 'Back to top'} <ArrowUp size={17}/></a>
    </footer>
  </main>;
}
