import { FileText, ZoomIn } from 'lucide-react'
import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import type { PricingSection } from '../data/clubPricingMockData'
import { ImageLightbox } from './ImageLightbox'

type Props = {
  sections: PricingSection[]
  current: PricingSection
  onSelect: (id: string) => void
}

export function ClubPricing({ sections, current, onSelect }: Props) {
  const pictures = current.blocks.filter(block => block.type === 'image')
  return <section className="club-pricing-page" role="tabpanel" aria-label="价目表">
    <CategoryTabs
      className="club-pricing-tabs"
      label="价目表分类"
      orientation="vertical"
      items={sections.map(({ id, label, icon }) => ({
        id, label, tabIcon: <span>{icon ? <img className="game-icon" src={icon} alt="" /> : <FileText size={23} />}</span>,
      }))}
      value={current.id}
      onChange={onSelect}
    />
    <div key={current.id} className="club-pricing-content" role="tabpanel" aria-label={current.label} tabIndex={0}>
      <article>
        <h2>{current.label}</h2>
        <ImageLightbox overlayId={`club-pricing-${current.id}`} label={`${current.label}图片`} images={pictures.map(image => image.src)}>
          {openImage => current.blocks.map((block, index) => {
            switch (block.type) {
              case 'heading': return <h3 key={index}>{block.text}</h3>
              case 'paragraph': return <p key={index}>{block.text}</p>
              case 'list': return <ul key={index}>{block.items.map(item => <li key={item}>{item}</li>)}</ul>
              case 'image': return <button
                key={index}
                type="button"
                className="club-pricing-image"
                aria-label={`查看${block.alt}大图`}
                onClick={() => openImage(pictures.indexOf(block))}
              >
                <img src={block.src} alt={block.alt} />
                <ZoomIn size={18} aria-hidden="true" />
              </button>
            }
          })}
        </ImageLightbox>
      </article>
    </div>
  </section>
}
