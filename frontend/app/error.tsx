'use client';

import { Button } from '@/components/ui/button';

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto mb-4 mt-top-spacing flex max-w-xl flex-col rounded-lg border border-border bg-white p-8 md:p-12">
      <h2 className="text-xl font-bold">Đã có lỗi xảy ra</h2>
      <p className="my-2">
        Đã có sự cố với cửa hàng. Đây có thể chỉ là lỗi tạm thời, vui lòng thử lại thao tác của bạn.
      </p>
      <Button size="lg" className="mt-4" onClick={() => reset()}>
        Thử lại
      </Button>
    </div>
  );
}

