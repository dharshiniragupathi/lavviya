import { BRAND_NAME } from '../utils/constants';

export const BrandLogo = ({
  variant = 'dark',
  className = 'h-12 w-auto',
  alt = BRAND_NAME,
}) => {
  const src =
    variant === 'light'
      ? '/images/laaviya-logo-light.png'
      : '/images/laaviya-logo-dark.png';

  return (
    <img
      src={src}
      alt={alt}
      className={`object-contain select-none ${className}`}
    />
  );
};
