import type { Payload } from 'payload'
import type { ContentDoc } from '../editor/content-schema'

/** Payload JSON fields require a string index signature at the document boundary. */
type SeedContentDoc = ContentDoc & Record<string, unknown>

/**
 * 텍스트 배열을 안전한 TipTap JSON Document 형식으로 변환합니다.
 */
export function docFromParagraphs(paragraphs: string[]): SeedContentDoc {
  return {
    type: 'doc',
    content: paragraphs.map((text) => ({
      type: 'paragraph',
      content: [{ type: 'text', text }],
    })),
  }
}

export const jihyangSiteSettingsData = {
  siteTitle: '법무법인 지향 집단소송센터',
  legalName: '법무법인 지향',
  representative: '남상철',
  contactPhone: '02-3476-6002',
  contactEmail: 'sosong@jihyanglaw.com',
  address: '서울특별시 서초구 남부순환로 2583, 7층(안내), 8층(서초동, 서희타워)',
  businessNumber: '214-88-75769',
  legalNote:
    '강원 분사무소: 강원특별자치도 강릉시 운정길 36, 2층(난곡동) Tel: 033-646-6002 Fax: 033-642-6003 | Copyrights © 2019 All Rights Reserved by 법무법인지향.',
  mainCtaEnabled: true,
  mainCtaLabel: '소송 참여 신청하기',
  mainCtaUrl: 'https://app.modusign.co.kr/magic-link/link/244fcbd0-4d14-11f1-99e3-559e6fc65484/authentication?shareType=URL',
  bannerDisplayLimit: 3,
}

export interface LawsuitSeedItem {
  title: string
  slug: string
  category: 'securities' | 'derivative' | 'consumer' | 'privacy' | 'etc'
  summary: string
  recruitmentStatus: 'recruiting' | 'recruitmentClosed' | 'inProgress' | 'concluded'
  stage: number
  applicationUrl?: string
  showCTA: boolean
  ctaPriority?: number
  publicationStatus: 'published' | 'draft' | 'private'
  contentBlocks: SeedContentDoc
}

export const jihyangLawsuitsData: LawsuitSeedItem[] = [
  {
    title: '쿠팡 개인정보 유출 손해배상 청구',
    slug: 'coupang-privacy',
    category: 'privacy',
    summary: '쿠팡 개인정보 유출 사실을 확인하여 피해자들을 위한 손해배상 소송 참가자를 모집합니다.',
    recruitmentStatus: 'recruiting',
    stage: 1,
    applicationUrl: 'https://app.modusign.co.kr/magic-link/link/244fcbd0-4d14-11f1-99e3-559e6fc65484/authentication?shareType=URL',
    showCTA: true,
    ctaPriority: 10,
    publicationStatus: 'published',
    contentBlocks: docFromParagraphs([
      '법무법인 지향은 쿠팡 개인정보 유출 피해자들을 위한 손해배상 소송 참가자를 모집하고 있습니다.',
      '1. 참여 자격: 쿠팡 개인정보 유출 사실을 확인하여 손해배상 소송에 참여를 원하는 분',
      '2. 소송의 목표: 개인정보 유출로 인한 정신적 고통 등 피해에 대한 위자료 청구 (청구액은 최소 30만원으로 제기하고 소송 진행 과정에서 밝혀지는 사실 관계에 따라 증액 예정)',
      '3. 참여 방법: 전자적 방식(정보보호 인증 획득)의 위임계약을 체결하고 소송비용을 납부하는 것으로 참여 완료',
      '4. 참가비: 10,000원, 승소 시 성공보수 10%(부가세 별도), 패소 시 아무 부담 없음',
      '5. 소송 관련 Q&A: 네이버 카페(https://cafe.naver.com/respectmyprivacy)에서 진행상황 및 질의응답을 확인하실 수 있습니다.',
    ]),
  },
  {
    title: '[3차] 삼성물산-제일모직 부당합병비율 관련 주주 손해배상 청구',
    slug: 'samsung-merger-3rd',
    category: 'securities',
    summary: '삼성물산-제일모직 부당합병비율 조작으로 인한 구 삼성물산 주주들의 3차 손해배상 청구 소송',
    recruitmentStatus: 'inProgress',
    stage: 3,
    showCTA: false,
    ctaPriority: 0,
    publicationStatus: 'published',
    contentBlocks: docFromParagraphs([
      '삼성물산-제일모직 합병비율 도출과정에서의 불법행위 및 자본시장법 위반으로 인해 피해를 입은 구 삼성물산 주주들을 대리하여 손해배상 청구 소송을 진행하고 있습니다.',
      '1. 참여 대상: 2015. 9. 1. 구 삼성물산(주) 및 제일모직(주) 합병기일 당시 구 삼성물산 주식을 보유하고 있던 주주 본인',
      '2. 주요 쟁점: 참여연대 보고서 등에 따른 적정 합병비율 추정치와 불공정한 합병비율 사이의 인과관계 입증 및 주당 손해액 감정',
      '3. 진행 경과: 법원에 소장 접수 완료 후 재판 진행 중',
    ]),
  },
  {
    title: '[2차] 삼성물산-제일모직 부당합병비율 관련 주주 손해배상 청구',
    slug: 'samsung-merger-2nd',
    category: 'securities',
    summary: '삼성물산-제일모직 부당합병비율 관련 구 삼성물산 주주 2차 손해배상 청구 소송',
    recruitmentStatus: 'inProgress',
    stage: 3,
    showCTA: false,
    ctaPriority: 0,
    publicationStatus: 'published',
    contentBlocks: docFromParagraphs([
      '삼성물산-제일모직 부당합병에 따른 구 삼성물산 주주 손해배상 청구 2차 소송 건입니다.',
      '합병 결의 당시 구 삼성물산 주식을 보유한 주주들의 정당한 재산상 손해 회복을 위해 다투고 있습니다.',
    ]),
  },
  {
    title: '[1차] 삼성물산-제일모직 부당합병비율 관련 주주 손해배상 청구',
    slug: 'samsung-merger-1st',
    category: 'securities',
    summary: '삼성물산-제일모직 부당합병비율 관련 구 삼성물산 주주 1차 손해배상 청구 소송',
    recruitmentStatus: 'inProgress',
    stage: 3,
    showCTA: false,
    ctaPriority: 0,
    publicationStatus: 'published',
    contentBlocks: docFromParagraphs([
      '삼성물산-제일모직 합병 과정의 불법성에 대응하여 최초로 제기된 1차 손해배상 청구 소송입니다.',
      '다수의 주주 원고단을 대리하여 법정 공방을 이어가고 있습니다.',
    ]),
  },
  {
    title: '페이스북 개인정보 유출로 인한 손해배상 청구소송',
    slug: 'facebook-privacy-action',
    category: 'privacy',
    summary: '페이스북 이용자의 개인정보 무단 제3자 제공에 따른 집단 손해배상 청구소송',
    recruitmentStatus: 'inProgress',
    stage: 3,
    showCTA: false,
    ctaPriority: 0,
    publicationStatus: 'published',
    contentBlocks: docFromParagraphs([
      '페이스북(메타)의 이용자 개인정보 제3자 무단 제공 사건과 관련하여 국내 피해자들을 대리한 손해배상 청구소송입니다.',
      '개인정보보호법 위반에 따른 정신적 피해 및 위자료 배상을 구하고 있습니다.',
      '방문 접수, 우편 접수, 이메일 접수(sosong@jihyanglaw.com) 관련 안내는 고객센터로 문의 바랍니다.',
    ]),
  },
  {
    title: '티빙(TVING) 개인정보 유출 손해배상 청구',
    slug: 'tving-privacy-action',
    category: 'privacy',
    summary: '티빙 서비스 이용자 개인정보 유출 사고에 따른 집단 손해배상 청구소송',
    recruitmentStatus: 'inProgress',
    stage: 3,
    showCTA: false,
    ctaPriority: 0,
    publicationStatus: 'published',
    contentBlocks: docFromParagraphs([
      '온라인 동영상 서비스 티빙(TVING)의 개인정보 유출 사건 피해자들을 대리하는 집단소송입니다.',
      '소송은 법원에 접수되어 배당된 재판부에서 심리가 진행 중입니다.',
      '진행상황은 법무법인 지향 공식 카페(https://cafe.naver.com/respectmyprivacy)에서 확인하실 수 있습니다.',
    ]),
  },
  {
    title: '롯데카드 개인정보 유출 손해배상 청구',
    slug: 'lottecard-privacy-action',
    category: 'privacy',
    summary: '롯데카드 회원 개인정보 유출 피해자 집단 손해배상 청구소송',
    recruitmentStatus: 'inProgress',
    stage: 3,
    showCTA: false,
    ctaPriority: 0,
    publicationStatus: 'published',
    contentBlocks: docFromParagraphs([
      '롯데카드 개인정보 유출 사고로 피해를 입은 카드 회원들을 대리하여 제기한 집단 손해배상 청구소송입니다.',
      '법원에 접수되어 각 재판부에 배당되어 진행 중입니다.',
    ]),
  },
  {
    title: '5·18민주화운동 유족 고유의 위자료 청구 소송',
    slug: 'may18-bereaved-compensation',
    category: 'etc',
    summary: '5·18민주화운동 관련자 유족들의 고유 위자료 청구 소송 대법원 파기환송 이끌어내',
    recruitmentStatus: 'concluded',
    stage: 4,
    showCTA: false,
    ctaPriority: 0,
    publicationStatus: 'published',
    contentBlocks: docFromParagraphs([
      '법무법인 지향(담당변호사 이상희, 양성우)은 5·18민주화운동 관련자 유족들을 대리하여 대한민국을 상대로 제기한 손해배상 소송에서 대법원 파기환송 판결을 이끌어냈습니다.',
      '국가공권력의 불법행위에 대한 유족 고유의 위자료 청구권이 인정된 역사적 판결입니다.',
    ]),
  },
]

export interface NoticeSeedItem {
  title: string
  slug: string
  caseNumber?: string
  lawsuitSlug: string
  publicationStatus: 'published' | 'draft' | 'private'
  contentBlocks: SeedContentDoc
}

export const jihyangNoticesData: NoticeSeedItem[] = [
  {
    title: '[공지] 쿠팡 소송 진행상황 안내드립니다',
    slug: 'notice-coupang-progress-20260914',
    lawsuitSlug: 'coupang-privacy',
    caseNumber: '2026가합쿠팡',
    publicationStatus: 'published',
    contentBlocks: docFromParagraphs([
      '안녕하세요 법무법인 지향입니다.',
      '저희 법무법인 지향에 대한 신뢰로 소송에 참여해 주셔서 다시 한번 감사드리며 참여자분들에게 안내드립니다.',
      '참여해주신 쿠팡 집단소송은 법원에 접수되어 여러 재판부로 나누어져 배당되었습니다.',
      '각 소송의 진행 상황을 네이버카페에 올려두었으니 해당하시는 사건번호를 클릭하시면 사건의 진행상황을 확인하실 수 있습니다. (로그인 없이 확인 가능합니다)',
      '네이버 카페 링크: https://cafe.naver.com/f-e/cafes/31568120/menus/51',
    ]),
  },
  {
    title: '[공지] 티빙 소송 진행상황 안내드립니다',
    slug: 'notice-tving-progress-20260914',
    lawsuitSlug: 'tving-privacy-action',
    caseNumber: '2026가합티빙',
    publicationStatus: 'published',
    contentBlocks: docFromParagraphs([
      '안녕하세요 법무법인 지향입니다.',
      '저희 법무법인 지향에 대한 신뢰로 소송에 참여해 주셔서 다시 한번 감사드리며 참여자분들에게 안내드립니다.',
      '참여해주신 티빙 집단소송은 법원에 접수되어 여러 재판부로 나누어져 배당되었습니다.',
      '소송상황을 네이버카페에 올려두었으니 사건의 진행상황을 확인하실 수 있습니다. (로그인 없이 확인 가능합니다)',
      '네이버 카페 링크: https://cafe.naver.com/f-e/cafes/31568120/menus/69',
    ]),
  },
  {
    title: '[공지] 롯데카드 소송 진행상황 안내드립니다',
    slug: 'notice-lottecard-progress-20260914',
    lawsuitSlug: 'lottecard-privacy-action',
    caseNumber: '2026가합롯데',
    publicationStatus: 'published',
    contentBlocks: docFromParagraphs([
      '안녕하세요 법무법인 지향입니다.',
      '저희 법무법인 지향에 대한 신뢰로 소송에 참여해 주셔서 다시 한번 감사드리며 참여자분들에게 안내드립니다.',
      '참여해주신 롯데카드 집단소송은 법원에 접수되어 여러 재판부로 나누어져 배당되었습니다.',
      '각 소송의 진행 상황을 네이버카페에 올려두었으니 해당하시는 사건번호를 클릭하시면 사건의 진행상황을 확인하실 수 있습니다. (로그인 없이 확인 가능합니다)',
      '네이버 카페 링크: https://cafe.naver.com/f-e/cafes/31568120/menus/50',
    ]),
  },
  {
    title: '[공지] 쿠팡, 롯데카드 개인정보유출 집단소송 카페 안내',
    slug: 'notice-cafe-guide-20260120',
    lawsuitSlug: 'coupang-privacy',
    publicationStatus: 'published',
    contentBlocks: docFromParagraphs([
      '안녕하세요. 법무법인 지향 입니다.',
      '소송진행사항 등의 문의 내역은 법무법인 지향 개인정보유출 집단소송 카페를 이용하여 확인해주시기 바랍니다.',
      '쿠팡집단소송법무법인지향 네이버 카페: https://cafe.naver.com/respectmyprivacy',
      '감사합니다.',
    ]),
  },
  {
    title: '[언론보도] 법무법인 지향, 쿠팡 경영진 미 SEC 증권법 위반 혐의 공식 고발',
    slug: 'notice-coupang-sec-report-20260922',
    lawsuitSlug: 'coupang-privacy',
    publicationStatus: 'published',
    contentBlocks: docFromParagraphs([
      '2026년 9월 22일, 법무법인 지향은 소비자 보호를 위한 집단소송법 제정연대와 함께 쿠팡(Coupang, Inc.) 김범석 의장 등 최고경영진의 허위 공시 및 미국 SEC 증권법 위반 혐의를 공식 고발하였습니다.',
      '이번 고발은 이병주, 이은우 변호사가 주도하였으며, 국내 피해자 권리 구제를 위해 최선을 다하고 있습니다.',
    ]),
  },
]

export interface FaqSeedItem {
  question: string
  lawsuitSlug: string
  sortOrder: number
  publicationStatus: 'published' | 'draft' | 'private'
  answer: SeedContentDoc
}

export const jihyangFaqsData: FaqSeedItem[] = [
  {
    question: '소송 참여 자격과 참가비는 어떻게 되나요?',
    lawsuitSlug: 'coupang-privacy',
    sortOrder: 1,
    publicationStatus: 'published',
    answer: docFromParagraphs([
      '쿠팡 개인정보 유출 사실을 확인하신 분이면 누구나 참여 가능합니다.',
      '참가비는 10,000원이며, 승소 시 성공보수는 10%(부가세 별도)입니다. 패소 시에는 일체의 추가 비용 부담이 없습니다.',
    ]),
  },
  {
    question: '소송 진행 상황은 어떻게 확인할 수 있나요?',
    lawsuitSlug: 'coupang-privacy',
    sortOrder: 2,
    publicationStatus: 'published',
    answer: docFromParagraphs([
      '법무법인 지향 공식 카페(https://cafe.naver.com/respectmyprivacy)에서 사건번호별 진행상황을 별도 회원가입 없이 확인하실 수 있습니다.',
      '주요 진행 단계마다 개별 안내 문자도 발송됩니다.',
    ]),
  },
  {
    question: '삼성물산 주주 소송 참여 자격은 무엇인가요?',
    lawsuitSlug: 'samsung-merger-3rd',
    sortOrder: 1,
    publicationStatus: 'published',
    answer: docFromParagraphs([
      '2015. 9. 1. 구 삼성물산(주) 및 제일모직(주) 합병기일 당시 구 삼성물산 주식을 보유하고 있던 주주 본인입니다.',
      '보통주 및 우선주 여부, 합병 결의 찬성 여부, 현재 주식 보유 여부와 무관하게 참여 가능합니다.',
    ]),
  },
  {
    question: '삼성물산 소송의 승소 가능성과 소멸시효는 어떤가요?',
    lawsuitSlug: 'samsung-merger-3rd',
    sortOrder: 2,
    publicationStatus: 'published',
    answer: docFromParagraphs([
      '형사재판 및 관련 민사 판결 등을 통해 부당한 합병비율과 불법행위의 인과관계가 소명되고 있어 승소 가능성이 높습니다.',
      '대법원 판례에 따라 형사 1심 판결 선고 전까지는 단기소멸시효가 도과되지 않는 것으로 판단됩니다.',
    ]),
  },
  {
    question: '온라인 소송 외에 방문이나 우편 접수도 가능한가요?',
    lawsuitSlug: 'facebook-privacy-action',
    sortOrder: 1,
    publicationStatus: 'published',
    answer: docFromParagraphs([
      '방문 접수, 우편 접수, 이메일 접수(sosong@jihyanglaw.com) 모두 가능합니다.',
      '주소: 서울시 서초구 남부순환로 2583, 7~8층 법무법인 지향 (전화: 02-3476-6002)',
    ]),
  },
]

export const jihyangBannersData = [
  {
    title: '쿠팡 개인정보 유출 피해 집단소송 참여자 모집',
    body: '“한 사람의 피해자부터 수 만 명의 권리자까지” 법무법인 지향이 공정한 사회를 위해 함께합니다.',
    position: 'hero' as const,
    sortOrder: 1,
    isActive: true,
    destinationUrl: 'https://app.modusign.co.kr/magic-link/link/244fcbd0-4d14-11f1-99e3-559e6fc65484/authentication?shareType=URL',
    publicationStatus: 'published' as const,
  },
  {
    title: '삼성물산-제일모직 부당합병 주주 손해배상 청구소송',
    body: '불공정한 합병비율로 침해된 주주의 정당한 권리와 가치를 되찾습니다.',
    position: 'top' as const,
    sortOrder: 2,
    isActive: true,
    destinationUrl: 'https://www.jihyanglaw.com',
    publicationStatus: 'published' as const,
  },
  {
    title: '법무법인 지향 집단소송 공식 네이버 카페',
    body: '실시간 소송 진행상황 및 질문과 답변을 카페에서 확인하실 수 있습니다.',
    position: 'bottom' as const,
    sortOrder: 3,
    isActive: true,
    destinationUrl: 'https://cafe.naver.com/respectmyprivacy',
    publicationStatus: 'published' as const,
  },
]

export const jihyangPopupsData = [
  {
    title: '쿠팡·롯데카드 개인정보유출 소송 진행상황 안내',
    body: '소송에 참여해주신 분들께 감사드리며, 법원에 접수되어 배당된 각 사건번호별 진행상황을 네이버 카페에서 확인하실 수 있습니다.',
    buttonLabel: '진행상황 확인하기',
    buttonUrl: 'https://cafe.naver.com/respectmyprivacy',
    isActive: true,
    sortOrder: 1,
    startAt: '2026-01-01T00:00:00.000Z',
    endAt: '2027-12-31T23:59:59.000Z',
    publicationStatus: 'published' as const,
  },
]

/**
 * Payload 인스턴스를 받아 지향 실제 데이터를 DB에 주입합니다.
 * 기존 데이터가 있으면 중복 생성하지 않고 업데이트하거나 유지합니다.
 */
export async function seedJihyangData(payload: Payload): Promise<{
  siteSettingsUpdated: boolean
  lawsuitsCreated: number
  noticesCreated: number
  faqsCreated: number
  bannersCreated: number
  popupsCreated: number
}> {
  // 1. SiteSettings 업데이트
  await payload.updateGlobal({
    slug: 'site-settings',
    overrideAccess: true,
    data: jihyangSiteSettingsData,
  })

  // 1-1. 데모 관리자 계정 생성 / 보장
  await (await import('../config/demo-admin')).ensureDemoAdmin(payload)

  // 2. Lawsuits 생성 / 업데이트
  const lawsuitMap = new Map<string, number>()
  let lawsuitsCreated = 0

  for (const item of jihyangLawsuitsData) {
    const existing = await payload.find({
      collection: 'lawsuits',
      where: { slug: { equals: item.slug } },
      limit: 1,
      overrideAccess: true,
    })

    if (existing.docs.length > 0) {
      const doc = existing.docs[0]
      lawsuitMap.set(item.slug, doc.id)
      await payload.update({
        collection: 'lawsuits',
        id: doc.id,
        overrideAccess: true,
        data: {
          title: item.title,
          category: item.category,
          summary: item.summary,
          recruitmentStatus: item.recruitmentStatus,
          stage: item.stage,
          applicationUrl: item.applicationUrl,
          showCTA: item.showCTA,
          ctaPriority: item.ctaPriority,
          publicationStatus: item.publicationStatus,
          contentBlocks: item.contentBlocks,
        },
      })
    } else {
      const created = await payload.create({
        collection: 'lawsuits',
        overrideAccess: true,
        data: {
          title: item.title,
          slug: item.slug,
          category: item.category,
          summary: item.summary,
          recruitmentStatus: item.recruitmentStatus,
          stage: item.stage,
          applicationUrl: item.applicationUrl,
          showCTA: item.showCTA,
          ctaPriority: item.ctaPriority,
          publicationStatus: item.publicationStatus,
          contentBlocks: item.contentBlocks,
        },
      })
      lawsuitMap.set(item.slug, created.id)
      lawsuitsCreated++
    }
  }

  // 3. Notices 생성 / 업데이트
  let noticesCreated = 0
  for (const item of jihyangNoticesData) {
    const lawsuitId = lawsuitMap.get(item.lawsuitSlug)
    if (!lawsuitId) continue

    const existing = await payload.find({
      collection: 'notices',
      where: { slug: { equals: item.slug } },
      limit: 1,
      overrideAccess: true,
    })

    if (existing.docs.length > 0) {
      await payload.update({
        collection: 'notices',
        id: existing.docs[0].id,
        overrideAccess: true,
        data: {
          title: item.title,
          caseNumber: item.caseNumber,
          lawsuit: lawsuitId,
          publicationStatus: item.publicationStatus,
          contentBlocks: item.contentBlocks,
        },
      })
    } else {
      await payload.create({
        collection: 'notices',
        overrideAccess: true,
        data: {
          title: item.title,
          slug: item.slug,
          caseNumber: item.caseNumber,
          lawsuit: lawsuitId,
          publicationStatus: item.publicationStatus,
          contentBlocks: item.contentBlocks,
        },
      })
      noticesCreated++
    }
  }

  // 4. FAQs 생성 / 업데이트
  let faqsCreated = 0
  for (const item of jihyangFaqsData) {
    const lawsuitId = lawsuitMap.get(item.lawsuitSlug)
    if (!lawsuitId) continue

    const existing = await payload.find({
      collection: 'faqs',
      where: {
        and: [{ question: { equals: item.question } }, { lawsuit: { equals: lawsuitId } }],
      },
      limit: 1,
      overrideAccess: true,
    })

    if (existing.docs.length > 0) {
      await payload.update({
        collection: 'faqs',
        id: existing.docs[0].id,
        overrideAccess: true,
        data: {
          answer: item.answer,
          sortOrder: item.sortOrder,
          publicationStatus: item.publicationStatus,
        },
      })
    } else {
      await payload.create({
        collection: 'faqs',
        overrideAccess: true,
        data: {
          question: item.question,
          lawsuit: lawsuitId,
          answer: item.answer,
          sortOrder: item.sortOrder,
          publicationStatus: item.publicationStatus,
        },
      })
      faqsCreated++
    }
  }

  // 5. Banners 생성 / 업데이트
  let bannersCreated = 0
  for (const item of jihyangBannersData) {
    const existing = await payload.find({
      collection: 'banners',
      where: { title: { equals: item.title } },
      limit: 1,
      overrideAccess: true,
    })

    if (existing.docs.length > 0) {
      await payload.update({
        collection: 'banners',
        id: existing.docs[0].id,
        overrideAccess: true,
        data: item,
      })
    } else {
      await payload.create({
        collection: 'banners',
        overrideAccess: true,
        data: item,
      })
      bannersCreated++
    }
  }

  // 6. Popups 생성 / 업데이트
  let popupsCreated = 0
  for (const item of jihyangPopupsData) {
    const existing = await payload.find({
      collection: 'popups',
      where: { title: { equals: item.title } },
      limit: 1,
      overrideAccess: true,
    })

    if (existing.docs.length > 0) {
      await payload.update({
        collection: 'popups',
        id: existing.docs[0].id,
        overrideAccess: true,
        data: item,
      })
    } else {
      await payload.create({
        collection: 'popups',
        overrideAccess: true,
        data: item,
      })
      popupsCreated++
    }
  }

  return {
    siteSettingsUpdated: true,
    lawsuitsCreated,
    noticesCreated,
    faqsCreated,
    bannersCreated,
    popupsCreated,
  }
}
