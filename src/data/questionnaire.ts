export type LikertOptionValue =
  | 'كبيرة جداً'
  | 'كبيرة'
  | 'متوسطة'
  | 'قليلة'
  | 'قليلة جداً';

export interface LikertOption {
  value: LikertOptionValue;
  score: number;
  shortLabel: string;
}

export const LIKERT_OPTIONS: LikertOption[] = [
  { value: 'كبيرة جداً', score: 5, shortLabel: '5 · كبيرة جداً' },
  { value: 'كبيرة', score: 4, shortLabel: '4 · كبيرة' },
  { value: 'متوسطة', score: 3, shortLabel: '3 · متوسطة' },
  { value: 'قليلة', score: 2, shortLabel: '2 · قليلة' },
  { value: 'قليلة جداً', score: 1, shortLabel: '1 · قليلة جداً' },
];

export interface DemographicQuestion {
  id: string;
  number: number;
  label: string;
  type: 'choice' | 'text';
  options?: string[];
  placeholder?: string;
}

export interface LikertItem {
  number: number;
  id: string;
  text: string;
  domainId: string;
  axisId: string;
}

export interface Domain {
  id: string;
  title: string;
  description?: string;
  items: LikertItem[];
}

export interface Axis {
  id: string;
  shortNavTitle: string;
  title: string;
  description?: string;
  domains: Domain[];
}

export const QUESTIONNAIRE_META = {
  toolTitle: 'أداة الاستبانة',
  university: 'جامعة القدس المفتوحة',
  college: 'عمادة الدراسات العليا والبحث العلمي',
  program: 'برنامج الدكتوراه في القيادة التربوية وسياسات التعليم',
  studyHeadline:
    'تقويم سياسات التعلم الرقمي في ضوء التكامل بين أبعاد ستيفلبيم (CIPP) ومعايير التحول الرقمي لتحسين جودة المخرجات التعليمية في فلسطين، أنموذج مقترح',
  salutation: 'حضرة مدير/ة المدرسة المحترم/ة،',
  greeting: 'تحية طيبة وبعد،',
  purposeParagraph:
    'تقوم الباحثة بدراسة بعنوان (تقويم سياسات التعلم الرقمي في ضوء التكامل بين أبعاد ستيفلبيم (CIPP) ومعايير التحول الرقمي لتحسين جودة المخرجات التعليمية في فلسطين، أنموذج مقترح)، استكمالاً لمتطلبات الحصول على درجة الدكتوراه في القيادة التربوية وسياسات التعليم من جامعة القدس المفتوحة.',
  instructionsParagraph:
    'تضع الباحثة بين أيديكم هذه الاستبانة التي تقيس واقع سياسات التعليم الرقمي في المدارس الحكومية في المحافظات الشمالية من وجهة نظر المديرين، راجيةً التكرم بقراءة الفقرات بدقة ووضع إشارة (✓) في المربع الذي يعبر عن رأيكم بموضوعية، علماً بأن البيانات ستُعامل بسرية تامة ولن تُستخدم إلا لأغراض البحث العلمي.',
  closingThanks: 'شاكرةً لكم حسن تعاونكم،،،',
  researcher: 'الباحثة: أسماء سمير قريناوي',
  supervisor: 'إشراف: أ.د. محمد عبد الإله الطيطي',
  part1Title: 'القسم الأول: البيانات الأولية (المتغيرات الديموغرافية والضابطة)',
  part1Instruction:
    'يُرجى اختيار الإجابة المناسبة، أو كتابة الإجابة في الفراغ المخصص:',
  part2Title: 'القسم الثاني: فقرات الاستبانة',
  part2Intro:
    'تتكون الاستبانة من ثلاثة محاور تضم (58) فقرة، يقيس المحور الأول أبعاد نموذج ستفلبيم (CIPP) الأربعة، ويقيس المحور الثاني معايير التحول الرقمي، في حين يقيس المحور الثالث جودة المخرجات التعليمية. ويُرجى قراءة كل فقرة واختيار الدرجة التي تعبّر عن واقع مدرستكم وفق التدرج الآتي (كبيرة جداً، كبيرة، متوسطة، قليلة، قليلة جداً)، علماً بأنه لا توجد إجابات صحيحة وأخرى خاطئة.',
  finalThankYou: 'مع خالص الشكر والتقدير لحسن تعاونكم',
};

export const DEMOGRAPHIC_QUESTIONS: DemographicQuestion[] = [
  {
    id: 'demo_1',
    number: 1,
    label: 'الجنس',
    type: 'choice',
    options: ['ذكر', 'أنثى'],
  },
  {
    id: 'demo_2',
    number: 2,
    label: 'العمر',
    type: 'choice',
    options: ['أقل من 35 سنة', 'من 35 إلى أقل من 45 سنة', '45 سنة فأكثر'],
  },
  {
    id: 'demo_3',
    number: 3,
    label: 'المؤهل العلمي',
    type: 'choice',
    options: ['بكالوريوس', 'دبلوم عالٍ / ماجستير', 'دكتوراه'],
  },
  {
    id: 'demo_4',
    number: 4,
    label: 'التخصص الأكاديمي',
    type: 'choice',
    options: ['علوم إنسانية (تربوية / أدبية)', 'علوم طبيعية وتطبيقية'],
  },
  {
    id: 'demo_5',
    number: 5,
    label: 'سنوات الخدمة في الإدارة المدرسية',
    type: 'choice',
    options: ['أقل من 5 سنوات', 'من 5 إلى 10 سنوات', 'أكثر من 10 سنوات'],
  },
  {
    id: 'demo_6',
    number: 6,
    label: 'المرحلة التعليمية للمدرسة',
    type: 'choice',
    options: [
      'ابتدائية (أساسية دنيا)',
      'إعدادية (أساسية عليا)',
      'ثانوية',
      'مشتركة (أكثر من مرحلة)',
    ],
  },
  {
    id: 'demo_7',
    number: 7,
    label: 'موقع المدرسة (التجمع السكاني)',
    type: 'choice',
    options: ['مدينة', 'قرية', 'مخيم'],
  },
  {
    id: 'demo_8',
    number: 8,
    label: 'المديرية (يُرجى الكتابة)',
    type: 'text',
    placeholder: 'مثال: نابلس، رام الله والبيرة، الخليل، جنين، طولكرم...',
  },
];

export const AXES: Axis[] = [
  {
    id: 'axis_1',
    shortNavTitle: 'المحور الأول (CIPP)',
    title: 'المحور الأول: أبعاد نموذج ستفلبيم (CIPP)',
    domains: [
      {
        id: 'domain_1_1',
        title: 'المجال الأول: بُعد السياق (Context) في سياسات التعليم الرقمي',
        description:
          'يقيس هذا المجال وضوح أهداف سياسات التعليم الرقمي ومدى توافقها مع البيئة التعليمية الفلسطينية',
        items: [
          {
            number: 1,
            id: 'q_1',
            axisId: 'axis_1',
            domainId: 'domain_1_1',
            text: 'تشرك الإدارة المدرسية المعلمين في صياغة أولويات التعليم الرقمي.',
          },
          {
            number: 2,
            id: 'q_2',
            axisId: 'axis_1',
            domainId: 'domain_1_1',
            text: 'تراعي سياسات التعليم الرقمي في المدرسة الظروف الطارئة التي تعطل الدوام.',
          },
          {
            number: 3,
            id: 'q_3',
            axisId: 'axis_1',
            domainId: 'domain_1_1',
            text: 'تأخذ سياسات التعليم الرقمي في الحسبان تفاوت قدرة الأسر على توفير الأجهزة والإنترنت.',
          },
          {
            number: 4,
            id: 'q_4',
            axisId: 'axis_1',
            domainId: 'domain_1_1',
            text: 'تدرس الإدارة المدرسية التجارب الدولية في التعليم الرقمي قبل تبنيها محلياً.',
          },
          {
            number: 5,
            id: 'q_5',
            axisId: 'axis_1',
            domainId: 'domain_1_1',
            text: 'تُجري المدرسة تشخيصاً دورياً لواقعها الرقمي لتحديد احتياجاتها الفعلية.',
          },
          {
            number: 6,
            id: 'q_6',
            axisId: 'axis_1',
            domainId: 'domain_1_1',
            text: 'تتوافق أهداف سياسات التعليم الرقمي مع متطلبات سوق العمل المستقبلي.',
          },
          {
            number: 7,
            id: 'q_7',
            axisId: 'axis_1',
            domainId: 'domain_1_1',
            text: 'تراعي سياسات التعليم الرقمي الخصوصية الثقافية والاجتماعية للمجتمع الفلسطيني.',
          },
        ],
      },
      {
        id: 'domain_1_2',
        title: 'المجال الثاني: بُعد المدخلات (Input) في سياسات التعليم الرقمي',
        description:
          'يقيس هذا المجال توافر الموارد المادية والبشرية والتقنية اللازمة لتنفيذ التعليم الرقمي',
        items: [
          {
            number: 8,
            id: 'q_8',
            axisId: 'axis_1',
            domainId: 'domain_1_2',
            text: 'يتوافر في المدرسة اتصال بالإنترنت عالي الكفاءة يلبي احتياجات التعلم.',
          },
          {
            number: 9,
            id: 'q_9',
            axisId: 'axis_1',
            domainId: 'domain_1_2',
            text: 'تتوافر للمعلمين أجهزة رقمية كافية لتوظيفها في عملية التدريس.',
          },
          {
            number: 10,
            id: 'q_10',
            axisId: 'axis_1',
            domainId: 'domain_1_2',
            text: 'تتوافر للطلبة أجهزة رقمية كافية لاستخدامها في التعلم داخل المدرسة.',
          },
          {
            number: 11,
            id: 'q_11',
            axisId: 'axis_1',
            domainId: 'domain_1_2',
            text: 'تُخصص المدرسة موازنة مالية كافية لصيانة وتشغيل التجهيزات الرقمية.',
          },
          {
            number: 12,
            id: 'q_12',
            axisId: 'axis_1',
            domainId: 'domain_1_2',
            text: 'يتلقى المعلمون تدريباً متخصصاً وكافياً على توظيف التكنولوجيا في التعليم.',
          },
          {
            number: 13,
            id: 'q_13',
            axisId: 'axis_1',
            domainId: 'domain_1_2',
            text: 'يتوافر في المدرسة دعم فني متخصص لمعالجة المشكلات التقنية فور حدوثها.',
          },
          {
            number: 14,
            id: 'q_14',
            axisId: 'axis_1',
            domainId: 'domain_1_2',
            text: 'تمتلك المدرسة خطة بديلة تضمن استمرار التعليم الرقمي عند انقطاع الكهرباء أو الإنترنت.',
          },
        ],
      },
      {
        id: 'domain_1_3',
        title: 'المجال الثالث: بُعد العمليات (Process) في سياسات التعليم الرقمي',
        description:
          'يقيس هذا المجال مدى تنفيذ سياسات التعليم الرقمي داخل المدرسة ومتابعة هذا التنفيذ وتحسينه أثناء التطبيق',
        items: [
          {
            number: 15,
            id: 'q_15',
            axisId: 'axis_1',
            domainId: 'domain_1_3',
            text: 'تتابع الإدارة المدرسية تنفيذ سياسات التعليم الرقمي وفق خطة زمنية معتمدة.',
          },
          {
            number: 16,
            id: 'q_16',
            axisId: 'axis_1',
            domainId: 'domain_1_3',
            text: 'يوظف المعلمون التكنولوجيا الرقمية في أنشطة صفية تتطلب مشاركة نشطة من الطلبة.',
          },
          {
            number: 17,
            id: 'q_17',
            axisId: 'axis_1',
            domainId: 'domain_1_3',
            text: 'يوظف المعلمون أدوات التقويم الإلكتروني لمتابعة تعلم الطلبة بشكل مستمر.',
          },
          {
            number: 18,
            id: 'q_18',
            axisId: 'axis_1',
            domainId: 'domain_1_3',
            text: 'تراعي ممارسات التعليم الرقمي الفروق الفردية والقدرات المتباينة بين الطلبة.',
          },
          {
            number: 19,
            id: 'q_19',
            axisId: 'axis_1',
            domainId: 'domain_1_3',
            text: 'تشرك المدرسة أولياء الأمور في متابعة تعلم أبنائهم عبر الوسائل الرقمية.',
          },
          {
            number: 20,
            id: 'q_20',
            axisId: 'axis_1',
            domainId: 'domain_1_3',
            text: 'ترصد المدرسة الصعوبات التي تواجه تنفيذ التعليم الرقمي أولاً بأول.',
          },
          {
            number: 21,
            id: 'q_21',
            axisId: 'axis_1',
            domainId: 'domain_1_3',
            text: 'تعدل المدرسة إجراءات تنفيذ التعليم الرقمي في ضوء نتائج المتابعة المستمرة.',
          },
        ],
      },
      {
        id: 'domain_1_4',
        title: 'المجال الرابع: بُعد المخرجات (Product) في نموذج CIPP',
        description:
          'يقيس هذا المجال مدى تحقق نتائج سياسات التعليم الرقمي على مستوى المدرسة وأثرها واستدامتها وقابليتها للنقل',
        items: [
          {
            number: 22,
            id: 'q_22',
            axisId: 'axis_1',
            domainId: 'domain_1_4',
            text: 'حققت سياسات التعليم الرقمي الأهداف التربوية التي وضعت من أجلها.',
          },
          {
            number: 23,
            id: 'q_23',
            axisId: 'axis_1',
            domainId: 'domain_1_4',
            text: 'وصلت خدمات التعليم الرقمي إلى جميع الفئات المستهدفة من الطلبة دون استثناء.',
          },
          {
            number: 24,
            id: 'q_24',
            axisId: 'axis_1',
            domainId: 'domain_1_4',
            text: 'أسهم تطبيق التعليم الرقمي في تطوير الممارسات التدريسية للمعلمين.',
          },
          {
            number: 25,
            id: 'q_25',
            axisId: 'axis_1',
            domainId: 'domain_1_4',
            text: 'تستخدم المدرسة نتائج تقويم التعليم الرقمي في اتخاذ قراراتها التطويرية.',
          },
          {
            number: 26,
            id: 'q_26',
            axisId: 'axis_1',
            domainId: 'domain_1_4',
            text: 'ترصد المدرسة الآثار غير المقصودة (السلبية أو الإيجابية) لتطبيق التعليم الرقمي.',
          },
          {
            number: 27,
            id: 'q_27',
            axisId: 'axis_1',
            domainId: 'domain_1_4',
            text: 'أصبحت ممارسات التعليم الرقمي جزءاً ثابتاً من الروتين المدرسي اليومي.',
          },
          {
            number: 28,
            id: 'q_28',
            axisId: 'axis_1',
            domainId: 'domain_1_4',
            text: 'يمكن نقل تجربة المدرسة في التعليم الرقمي إلى مدارس أخرى مماثلة.',
          },
        ],
      },
    ],
  },
  {
    id: 'axis_2',
    shortNavTitle: 'المحور الثاني (التحول)',
    title: 'المحور الثاني: معايير التحول الرقمي',
    description:
      'يقيس هذا المحور مدى جاهزية المدرسة للتحول الرقمي من حيث القيادة والحوكمة والأنظمة والبنية التحتية والابتكار والكفاءة الرقمية.',
    domains: [
      {
        id: 'domain_2_1',
        title: 'المجال الأول: القيادة الرقمية والحوكمة',
        items: [
          {
            number: 29,
            id: 'q_29',
            axisId: 'axis_2',
            domainId: 'domain_2_1',
            text: 'تمتلك المدرسة استراتيجية رقمية مكتوبة وواضحة توجه عملية التحول.',
          },
          {
            number: 30,
            id: 'q_30',
            axisId: 'axis_2',
            domainId: 'domain_2_1',
            text: 'يمارس مدير المدرسة دوراً قيادياً فاعلاً في نشر الثقافة الرقمية بين العاملين.',
          },
          {
            number: 31,
            id: 'q_31',
            axisId: 'axis_2',
            domainId: 'domain_2_1',
            text: 'توزع المدرسة مسؤوليات التحول الرقمي على فريق عمل محدد بوضوح.',
          },
          {
            number: 32,
            id: 'q_32',
            axisId: 'axis_2',
            domainId: 'domain_2_1',
            text: 'تستند القرارات المدرسية إلى البيانات الرقمية المتاحة والمحدثة.',
          },
          {
            number: 33,
            id: 'q_33',
            axisId: 'axis_2',
            domainId: 'domain_2_1',
            text: 'تطبق المدرسة إجراءات صارمة لحماية بيانات الطلبة وخصوصيتهم.',
          },
          {
            number: 34,
            id: 'q_34',
            axisId: 'axis_2',
            domainId: 'domain_2_1',
            text: 'تتوافر في المدرسة ضوابط واضحة للأمن الرقمي والاستخدام الآمن للتكنولوجيا.',
          },
        ],
      },
      {
        id: 'domain_2_2',
        title: 'المجال الثاني: الأنظمة والبنية التحتية الرقمية',
        items: [
          {
            number: 35,
            id: 'q_35',
            axisId: 'axis_2',
            domainId: 'domain_2_2',
            text: 'تدار الشؤون الإدارية والأكاديمية عبر أنظمة رقمية متكاملة ومترابطة.',
          },
          {
            number: 36,
            id: 'q_36',
            axisId: 'axis_2',
            domainId: 'domain_2_2',
            text: 'يتم تحديث التجهيزات والبرمجيات الرقمية في المدرسة بصورة دورية.',
          },
          {
            number: 37,
            id: 'q_37',
            axisId: 'axis_2',
            domainId: 'domain_2_2',
            text: 'توفر المدرسة برامج تنمية مهنية مستمرة للعاملين في المجال الرقمي.',
          },
          {
            number: 38,
            id: 'q_38',
            axisId: 'axis_2',
            domainId: 'domain_2_2',
            text: 'تستخدم المدرسة أدوات تقييم ذاتي لقياس مدى جاهزيتها الرقمية.',
          },
        ],
      },
      {
        id: 'domain_2_3',
        title: 'المجال الثالث: الابتكار الرقمي والكفاءة',
        items: [
          {
            number: 39,
            id: 'q_39',
            axisId: 'axis_2',
            domainId: 'domain_2_3',
            text: 'يمتلك المعلمون الكفايات الرقمية اللازمة لتصميم مواقف تعليمية تفاعلية.',
          },
          {
            number: 40,
            id: 'q_40',
            axisId: 'axis_2',
            domainId: 'domain_2_3',
            text: 'يمتلك العاملون في الإدارة المدرسية الكفايات الرقمية اللازمة لأداء مهامهم.',
          },
          {
            number: 41,
            id: 'q_41',
            axisId: 'axis_2',
            domainId: 'domain_2_3',
            text: 'تشجع المدرسة المبادرات الرقمية المبتكرة التي يقدمها المعلمون.',
          },
          {
            number: 42,
            id: 'q_42',
            axisId: 'axis_2',
            domainId: 'domain_2_3',
            text: 'توظف المدرسة تقنيات ناشئة (كالذكاء الاصطناعي) في التعليم وفق ضوابط محددة.',
          },
          {
            number: 43,
            id: 'q_43',
            axisId: 'axis_2',
            domainId: 'domain_2_3',
            text: 'تقيم المدرسة شراكات مع مؤسسات خارجية لدعم عملية التحول الرقمي.',
          },
          {
            number: 44,
            id: 'q_44',
            axisId: 'axis_2',
            domainId: 'domain_2_3',
            text: 'تبرز المدرسة الممارسات الرقمية المتميزة وتعمل على نشرها وتعميمها.',
          },
        ],
      },
    ],
  },
  {
    id: 'axis_3',
    shortNavTitle: 'المحور الثالث (الجودة)',
    title: 'المحور الثالث: جودة المخرجات التعليمية',
    description:
      'يقيس هذا المحور جودة المخرجات التعليمية لدى الطلبة في مجالاتها المعرفية والمهارية والرقمية والأخلاقية.',
    domains: [
      {
        id: 'domain_3_1',
        title: 'المجال الأول: النواتج المعرفية',
        items: [
          {
            number: 45,
            id: 'q_45',
            axisId: 'axis_3',
            domainId: 'domain_3_1',
            text: 'أسهم التعليم الرقمي في رفع مستوى التحصيل الدراسي للطلبة.',
          },
          {
            number: 46,
            id: 'q_46',
            axisId: 'axis_3',
            domainId: 'domain_3_1',
            text: 'ساعد التعليم الرقمي الطلبة على فهم المفاهيم الدراسية بعمق.',
          },
          {
            number: 47,
            id: 'q_47',
            axisId: 'axis_3',
            domainId: 'domain_3_1',
            text: 'أسهم التعليم الرقمي في تحسين قدرة الطلبة على الاحتفاظ بالمعلومات وتوظيفها.',
          },
          {
            number: 48,
            id: 'q_48',
            axisId: 'axis_3',
            domainId: 'domain_3_1',
            text: 'أسهم التعليم الرقمي في معالجة الفاقد التعليمي لدى الطلبة.',
          },
          {
            number: 49,
            id: 'q_49',
            axisId: 'axis_3',
            domainId: 'domain_3_1',
            text: 'ساعد التعليم الرقمي الطلبة على ربط المعرفة بمواقف الحياة الواقعية.',
          },
        ],
      },
      {
        id: 'domain_3_2',
        title: 'المجال الثاني: النواتج المهارية',
        items: [
          {
            number: 50,
            id: 'q_50',
            axisId: 'axis_3',
            domainId: 'domain_3_2',
            text: 'أسهم التعليم الرقمي في تنمية مهارات التفكير الناقد لدى الطلبة.',
          },
          {
            number: 51,
            id: 'q_51',
            axisId: 'axis_3',
            domainId: 'domain_3_2',
            text: 'أسهم التعليم الرقمي في تنمية قدرة الطلبة على حل المشكلات.',
          },
          {
            number: 52,
            id: 'q_52',
            axisId: 'axis_3',
            domainId: 'domain_3_2',
            text: 'أتاح التعليم الرقمي للطلبة فرصاً لإنتاج أعمال إبداعية.',
          },
          {
            number: 53,
            id: 'q_53',
            axisId: 'axis_3',
            domainId: 'domain_3_2',
            text: 'أسهم التعليم الرقمي في تنمية مهارات التواصل والعمل التعاوني لدى الطلبة.',
          },
        ],
      },
      {
        id: 'domain_3_3',
        title: 'المجال الثالث: النواتج الرقمية والأخلاقية',
        items: [
          {
            number: 54,
            id: 'q_54',
            axisId: 'axis_3',
            domainId: 'domain_3_3',
            text: 'يمتلك الطلبة مهارات رقمية تمكنهم من استخدام المنصات التعليمية بكفاءة.',
          },
          {
            number: 55,
            id: 'q_55',
            axisId: 'axis_3',
            domainId: 'domain_3_3',
            text: 'أصبح الطلبة قادرين على البحث عن المعلومات في مصادر رقمية موثوقة.',
          },
          {
            number: 56,
            id: 'q_56',
            axisId: 'axis_3',
            domainId: 'domain_3_3',
            text: 'أسهم التعليم الرقمي في تنمية قدرة الطلبة على التعلم الذاتي.',
          },
          {
            number: 57,
            id: 'q_57',
            axisId: 'axis_3',
            domainId: 'domain_3_3',
            text: 'يتعامل الطلبة مع التكنولوجيا بصورة آمنة ومسؤولة.',
          },
          {
            number: 58,
            id: 'q_58',
            axisId: 'axis_3',
            domainId: 'domain_3_3',
            text: 'يلتزم الطلبة بالقيم الأخلاقية عند استخدام المحتوى الرقمي.',
          },
        ],
      },
    ],
  },
];

export const ALL_LIKERT_ITEMS: LikertItem[] = AXES.flatMap((axis) =>
  axis.domains.flatMap((domain) => domain.items)
);

export const LIKERT_SCORE_MAP: Record<string, number> = {
  'كبيرة جداً': 5,
  'كبيرة': 4,
  'متوسطة': 3,
  'قليلة': 2,
  'قليلة جداً': 1,
};

export interface QuestionnaireAnswers {
  demographics: Record<string, string>;
  items: Record<string, LikertOptionValue>;
}

export function getCanonicalQuestionList(): Array<{
  key: string;
  title: string;
  section: string;
}> {
  const list: Array<{ key: string; title: string; section: string }> = [];
  for (const dq of DEMOGRAPHIC_QUESTIONS) {
    list.push({
      key: dq.id,
      title: `${dq.number}. ${dq.label}`,
      section: 'demographics',
    });
  }
  for (const item of ALL_LIKERT_ITEMS) {
    list.push({
      key: item.id,
      title: `${item.number}. ${item.text}`,
      section: item.axisId,
    });
  }
  return list;
}
