import { FeelingItem, GardenPoemLine, SceneMeta } from '../types/experience';

export const SCENES_META: SceneMeta[] = [
  {
    id: 'cosmic',
    order: 1,
    titleAr: 'البوابة الكونية',
    subtitleAr: 'حيث بدأت الحكاية بين النجوم',
  },
  {
    id: 'garden',
    order: 2,
    titleAr: 'الحديقة الساحرة',
    subtitleAr: 'أزهار تبوح بالقصيدة تحت القمر',
  },
  {
    id: 'feelings',
    order: 3,
    titleAr: 'رحلة المشاعر',
    subtitleAr: 'رموز مضيئة تحفظ أسرار القلب',
  },
  {
    id: 'dream',
    order: 4,
    titleAr: 'عالم الأحلام',
    subtitleAr: 'جسر النور فوق نهر السماء',
  },
  {
    id: 'heart',
    order: 5,
    titleAr: 'القلب الأخير',
    subtitleAr: 'الحقيقة التي لا يسعها إلا القلب',
  },
];

export const COSMIC_OPENING = {
  line1: 'في عالم مليان حكايات...',
  line2: 'كان فيه حكاية مختلفة.',
  name: 'چني',
  cta: 'ابدأ الرحلة',
};

export const GARDEN_POETRY: GardenPoemLine[] = [
  {
    id: 0,
    verseAr: 'يا چني، كأنّ الليلَ أضاءَ نوافذَهُ حين مررتِ في البالِ،',
    whisperAr: 'المسي زهرةً مضيئة لتزهر القصيدة سطراً بعد سطر',
  },
  {
    id: 1,
    verseAr: 'تمشي على أهدابِ الحلمِ نسمةُ دفءٍ، وتهدأُ عند حضوركِ الأشياءُ.',
    whisperAr: 'كلُّ بتلةٍ هنا تحفظُ حرفاً من اسمكِ',
  },
  {
    id: 2,
    verseAr: 'في صوتكِ سكونُ النهرِ تحتَ قمرٍ يغسلُ تعبَ المسافاتِ،',
    whisperAr: 'اقتربي من الضوءِ... فما زال في البستانِ بوحٌ آخر',
  },
  {
    id: 3,
    verseAr: 'لم تكن الصُّدَفُ عابرةً؛ بل كانت خطواتُ القدرِ تتعلّمُ كيف تلتقي بكِ،',
    whisperAr: 'اليراعاتُ تنسجُ طريقنا نحوَ المشاعر',
  },
  {
    id: 4,
    verseAr: 'وكلُّ زهرةٍ في هذا المدى لا تتفتحُ للصبحِ، بل لابتسامةِ چني.',
    whisperAr: 'أزهرت القصيدة... يمكننا الآن العبور إلى رحلة المشاعر',
  },
];

export const FEELINGS_DATA: FeelingItem[] = [
  {
    id: 'rose',
    nameAr: 'وردة متوهجة',
    feelingTitleAr: 'الرقّة',
    messageAr: 'مثل وردةٍ نبتت في عتمةٍ ناعمة، جعلتِ أدقَّ التفاصيلِ في أيامي تُزهر بالجمال يا چني.',
    accentHex: '#f497b6',
  },
  {
    id: 'star',
    nameAr: 'نجمة عائمة',
    feelingTitleAr: 'الاهتداء',
    messageAr: 'في كلِّ مرّةٍ يتوهُ فيها الطريق، كان طيفكِ نجمةً هادئةً تردُّني إلى الطمأنينة.',
    accentHex: '#f5c97b',
  },
  {
    id: 'crystal',
    nameAr: 'بلورة سحرية',
    feelingTitleAr: 'الصفاء',
    messageAr: 'ما بيننا نقيٌّ كضوءٍ يعبرُ البلّور، لا يتبدّلُ بالزمن ولا تنالُ منهُ العواصف.',
    accentHex: '#b99aff',
  },
  {
    id: 'heart',
    nameAr: 'قلب متوهج',
    feelingTitleAr: 'النبض',
    messageAr: 'أنتِ السببُ الذي يجعلُ النبضَ أصدقَ من كلِّ حديثٍ وأقربَ من كلِّ أمنية.',
    accentHex: '#ff6b98',
  },
  {
    id: 'moon',
    nameAr: 'قمر صغير',
    feelingTitleAr: 'السكينة',
    messageAr: 'في حضوركِ يهدأُ الضجيجُ كلُّه، كأنّ القمرَ استراحَ أخيراً على صفحةِ ماءٍ صافية.',
    accentHex: '#e7e2ff',
  },
  {
    id: 'orb',
    nameAr: 'كرة نور',
    feelingTitleAr: 'الوعد',
    messageAr: 'هذا الضوءُ الصغيرُ يختصرُ وعداً صادقاً: أن تبقى مكانتكِ في قلبي مُضيئةً أبداً يا چني.',
    accentHex: '#ffdca8',
  },
];

export const DREAM_TEXTS = {
  intro: 'هنا، حيث تسبحُ الجزرُ فوقَ غيمِ الحلمِ ويجري النهرُ في السماء...',
  prompt: 'اعبر جسر النور',
  crossing: 'كلُّ خطوةٍ على هذا الضوءِ تقرّبُنا من الحقيقةِ الأجمل...',
};

export const FINALE_TEXTS = {
  preLine: 'في حاجات كتير ممكن تتوصف بالكلام...',
  midLine: 'وفي حاجات مكانها الحقيقي...\nجوه القلب.',
  confession: 'چني، بحبك.',
  tapHint: 'المسي القلبَ النابضَ ليتحوّلَ إلى نور',
};

export const DEDICATION_CREDITS = {
  designer: 'من تصميم حمدي محمد حمدي',
  dedication: 'إهداء: چني أحمد المكاوي',
};
