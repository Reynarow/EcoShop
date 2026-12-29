import { Suspense } from "react";
import Hero from "@/components/home/hero";
import Features from "@/components/home/features";
import DealsBanner from "@/components/home/deals-banner";
import Categories from "@/components/home/categories";
import ProductsSection, { NewProductsSection, ProductsSectionSkeleton } from "@/components/home/products-section";
import Newsletter from "@/components/home/newsletter";

export default function Home() {
  return (
    <main className="min-h-screen">
      <Hero />
      <Suspense fallback={null}>
        <NewProductsSection />
      </Suspense>
      <Features />
      <DealsBanner />
      <Categories />
      <Suspense fallback={<ProductsSectionSkeleton />}>
        <ProductsSection />
      </Suspense>
      <Newsletter />
    </main>
  );
}
