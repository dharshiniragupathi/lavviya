import { BRAND_NAME } from '../utils/constants';

export const BrandLogo = () => (
  <div className="inline-flex flex-col items-start">
    <span className="font-display text-2xl tracking-[0.26em] text-deep-chocolate sm:text-3xl">
      {BRAND_NAME}
    </span>
    <span className="text-[10px] font-medium uppercase tracking-[0.34em] text-muted-mocha">
      Atelier &bull; India
    </span>
  </div>
);
