import { BrandStory } from '../components/home/BrandStory';
import { CategorySection } from '../components/home/CategorySection';
import { FeaturedProducts } from '../components/home/FeaturedProducts';
import { HeroBanner } from '../components/home/HeroBanner';
import { InstagramSection } from '../components/home/InstagramSection';
import { NewArrivals } from '../components/home/NewArrivals';
import { Testimonials } from '../components/home/Testimonials';

const HomePage = () => (
  <div className="animate-fade-in">
    <HeroBanner />
    <CategorySection />
    <NewArrivals />
    <FeaturedProducts />
    <BrandStory />
    <Testimonials />
    <InstagramSection />
  </div>
);

export default HomePage;
