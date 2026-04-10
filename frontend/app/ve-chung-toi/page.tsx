import type { Metadata } from 'next';
import Link from 'next/link';
import { PageLayout } from '@/components/layout/page-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'LUMI Eyewear | Về chúng tôi',
  description:
    'Câu chuyện thương hiệu Lumieyewear, triết lý thiết kế và cách chúng tôi tạo ra những chiếc kính có cá tính nhưng vẫn dễ đeo mỗi ngày.',
};

const principles = [
  {
    title: 'Rõ nét trong thiết kế',
    description:
      'Chúng tôi theo đuổi phom kính sạch, gọn và có điểm nhấn. Mỗi đường cong đều phải phục vụ cho cả thẩm mỹ lẫn độ dễ đeo.',
  },
  {
    title: 'Cá tính vừa đủ',
    description:
      'Lumieyewear không chạy theo xu hướng ngắn hạn. Chúng tôi tạo ra những mẫu kính đủ khác biệt để bạn nhận ra chính mình trong đó.',
  },
  {
    title: 'Thoải mái là tiêu chuẩn',
    description:
      'Một chiếc kính đẹp nhưng gây khó chịu thì không thể là chiếc kính tốt. Chúng tôi ưu tiên độ ôm, trọng lượng và trải nghiệm đeo cả ngày.',
  },
];

const processSteps = [
  {
    index: '01',
    title: 'Chọn form',
    text: 'Bắt đầu từ cấu trúc khuôn mặt, tỷ lệ gọng và ngôn ngữ tạo hình để tìm phom phù hợp.',
  },
  {
    index: '02',
    title: 'Tinh chỉnh vật liệu',
    text: 'Tối ưu độ nhẹ, độ bền và cảm giác chạm tay để gọng kính bền đẹp theo thời gian.',
  },
  {
    index: '03',
    title: 'Hoàn thiện trải nghiệm',
    text: 'Hoàn thiện từng chi tiết nhỏ như bản lề, đệm mũi và cân bằng tổng thể khi đeo.',
  },
];

const highlights = [
  'Thiết kế tối giản nhưng không vô vị',
  'Ưu tiên phom kính dễ đeo hằng ngày',
  'Tinh thần hiện đại, gọn gàng và có chiều sâu',
];

export default function VeChungToiPage() {
  return (
    <PageLayout>
      <div className="pt-[var(--top-spacing)]">
        <section className="relative overflow-hidden border-b border-border/60 bg-[radial-gradient(circle_at_top_left,_rgba(24,0,173,0.14),_transparent_32%),radial-gradient(circle_at_top_right,_rgba(255,222,89,0.18),_transparent_28%),linear-gradient(180deg,_rgba(255,255,255,0.96),_rgba(245,242,236,1))]">
          <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.06)_0%,rgba(255,255,255,0)_45%,rgba(24,0,173,0.05)_100%)]" />
          <div className="relative container mx-auto px-4 py-14 md:py-20">
            <div className="max-w-5xl">
              <Badge variant="outline-secondary" className="mb-6 bg-background/70 backdrop-blur">
                Về chúng tôi
              </Badge>
              <h1 className="max-w-4xl text-5xl font-semibold tracking-tight text-balance md:text-7xl">
                Lumieyewear tạo ra những chiếc kính có cá tính, nhưng vẫn đủ tinh gọn để sống cùng bạn mỗi ngày.
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-7 text-neutral-700 md:text-lg">
                Chúng tôi tin một chiếc kính tốt không chỉ làm đẹp khuôn mặt, mà còn làm rõ cách bạn xuất hiện trước thế
                giới. Vì vậy, Lumieyewear luôn đi theo hướng tối giản, hiện đại và có điểm nhấn rất riêng.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" className="bg-black text-white hover:bg-black/90">
                  <Link href="/shop">Khám phá bộ sưu tập</Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="border-black/10 bg-white/70 backdrop-blur">
                  <Link href="#story">Tìm hiểu câu chuyện</Link>
                </Button>
              </div>
            </div>

            <div className="mt-14 grid gap-4 md:grid-cols-3">
              {principles.map((item) => (
                <article
                  key={item.title}
                  className="rounded-3xl border border-black/10 bg-white/75 p-6 shadow-[0_20px_60px_rgba(24,0,173,0.08)] backdrop-blur"
                >
                  <h2 className="text-lg font-semibold text-black">{item.title}</h2>
                  <p className="mt-3 text-sm leading-6 text-neutral-700">{item.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="story" className="container mx-auto px-4 py-16 md:py-24">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-neutral-500">Câu chuyện thương hiệu</p>
              <h2 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight md:text-5xl text-balance">
                Một thương hiệu kính được xây từ cảm giác muốn nhìn mọi thứ rõ ràng hơn.
              </h2>
              <div className="mt-6 space-y-4 text-base leading-7 text-neutral-700 md:text-lg">
                <p>
                  Lumieyewear bắt đầu từ một câu hỏi rất đơn giản: tại sao một chiếc kính đẹp lại thường quá khó để đeo
                  trong đời sống thực? Câu hỏi đó dẫn chúng tôi tới một hướng làm việc khác: bớt chi tiết thừa, giữ lại
                  đường nét cần thiết, và làm mọi thứ thật cân bằng.
                </p>
                <p>
                  Kết quả là những thiết kế có tinh thần thời trang rõ ràng nhưng không phô trương. Dù bạn thích sắc lạnh,
                  mềm mại hay hơi nổi loạn, Lumieyewear đều muốn mang tới một lựa chọn đủ dễ đeo, đủ khác biệt và đủ bền
                  để đồng hành lâu dài.
                </p>
              </div>
            </div>

            <div className="grid gap-4">
              <div className="rounded-[2rem] border border-black/10 bg-black p-8 text-white shadow-[0_30px_90px_rgba(0,0,0,0.18)]">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">Tinh thần thiết kế</p>
                <p className="mt-4 text-2xl font-semibold leading-tight">Tối giản, hiện đại, không lẫn vào đám đông.</p>
                <p className="mt-4 text-sm leading-6 text-white/75">
                  Chúng tôi thích những sản phẩm có khoảng thở. Mỗi chi tiết đều cần lý do tồn tại.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-[2rem] border border-black/10 bg-[#1800ad] p-6 text-white">
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/60">Điểm nhấn</p>
                  <p className="mt-3 text-3xl font-semibold">Form sắc nét</p>
                  <p className="mt-2 text-sm leading-6 text-white/80">Tạo cảm giác rõ ràng và tự tin khi đeo.</p>
                </div>
                <div className="rounded-[2rem] border border-black/10 bg-white p-6 shadow-[0_20px_50px_rgba(0,0,0,0.06)]">
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neutral-500">Ưu tiên</p>
                  <p className="mt-3 text-3xl font-semibold text-black">Thoải mái</p>
                  <p className="mt-2 text-sm leading-6 text-neutral-700">Nhẹ, cân bằng và phù hợp cho cả ngày dài.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-border/60 bg-[#f4efe6]">
          <div className="container mx-auto px-4 py-16 md:py-20">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-neutral-500">Cách chúng tôi làm việc</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-5xl">
                  Từ ý tưởng đến một chiếc kính bạn thật sự muốn đeo.
                </h2>
              </div>
              <div className="max-w-xl text-sm leading-6 text-neutral-700 md:text-base">
                Chúng tôi không cố làm mọi thứ thật ồn ào. Mục tiêu là tạo ra một sản phẩm có tính nhận diện, nhưng vẫn giữ
                được sự tinh tế khi đứng cạnh quần áo, phụ kiện và lối sống của bạn.
              </div>
            </div>

            <div className="mt-10 grid gap-4 lg:grid-cols-3">
              {processSteps.map((step) => (
                <article
                  key={step.index}
                  className="rounded-[2rem] border border-black/10 bg-white p-6 shadow-[0_16px_50px_rgba(0,0,0,0.05)]"
                >
                  <p className="text-sm font-semibold uppercase tracking-[0.3em] text-neutral-400">{step.index}</p>
                  <h3 className="mt-4 text-2xl font-semibold text-black">{step.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-neutral-700">{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-16 md:py-24">
          <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
            <div className="rounded-[2rem] bg-[linear-gradient(180deg,#111111,#1f1f1f)] p-8 text-white shadow-[0_30px_90px_rgba(0,0,0,0.18)]">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/55">Cam kết</p>
              <h2 className="mt-4 text-3xl font-semibold md:text-4xl">Ba điều Lumieyewear không thỏa hiệp.</h2>
              <ul className="mt-8 space-y-4 text-sm leading-6 text-white/82">
                {highlights.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="mt-2 h-2.5 w-2.5 rounded-full bg-[#ffde59]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <article className="rounded-[2rem] border border-black/10 bg-white p-6 shadow-[0_16px_40px_rgba(0,0,0,0.05)] sm:col-span-2">
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-neutral-500">Đối tượng của chúng tôi</p>
                <p className="mt-3 max-w-2xl text-lg leading-8 text-neutral-800">
                  Những người cần một chiếc kính đủ đẹp để tạo dấu ấn, đủ gọn để mặc với mọi thứ, và đủ thoải mái để quên
                  rằng mình đang đeo nó.
                </p>
              </article>

              <article className="rounded-[2rem] border border-black/10 bg-[#ffde59]/40 p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neutral-500">Màu sắc</p>
                <p className="mt-3 text-2xl font-semibold text-black">Tinh tế, không đơn điệu</p>
                <p className="mt-2 text-sm leading-6 text-neutral-700">Bảng màu được dùng như một điểm nhấn, không phải để lấn át.</p>
              </article>

              <article className="rounded-[2rem] border border-black/10 bg-[#1800ad]/10 p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-neutral-500">Trải nghiệm</p>
                <p className="mt-3 text-2xl font-semibold text-black">Dễ chọn, dễ đeo</p>
                <p className="mt-2 text-sm leading-6 text-neutral-700">Mục tiêu là bạn cảm thấy hợp ngay từ lần đầu chạm mắt.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="px-4 pb-16 md:pb-24">
          <div className="container mx-auto rounded-[2.5rem] bg-[#1800ad] px-6 py-10 text-white md:px-10 md:py-12">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/65">Tiếp theo</p>
                <h2 className="mt-4 text-3xl font-semibold md:text-5xl">
                  Xem bộ sưu tập và tìm chiếc kính hợp với bạn.
                </h2>
              </div>
              <Button asChild size="lg" className="bg-white text-black hover:bg-white/90">
                <Link href="/shop">Mua ngay</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </PageLayout>
  );
}