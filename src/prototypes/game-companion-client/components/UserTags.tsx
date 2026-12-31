import { maxUserTags, userTagImages, type UserTag } from '../data/userTags'

export function UserTags({ tags }: { tags: UserTag[] }) {
  if (!tags.length) return null
  return <div className="user-image-tags" role="group" aria-label="用户标签">
    {tags.map(tag => <img key={tag} src={userTagImages[tag]} alt={tag} title={tag} />)}
  </div>
}

export function UserTagPicker({ tags, onChange }: { tags: UserTag[]; onChange: (tags: UserTag[]) => void }) {
  return <section className="personal-field personal-field--full user-tag-picker" aria-label="用户标签">
    <div>用户标签 <span aria-live="polite">{tags.length}/{maxUserTags}</span></div>
    <div className="user-tag-picker__options">
      {(Object.keys(userTagImages) as UserTag[]).map(tag => {
        const index = tags.indexOf(tag)
        const selected = index >= 0
        return <button key={tag} type="button" aria-pressed={selected}
          disabled={!selected && tags.length >= maxUserTags}
          onClick={() => onChange(selected ? tags.filter(item => item !== tag) : [...tags, tag])}>
          <img src={userTagImages[tag]} alt={tag} />
          {selected && <span aria-hidden="true">{index + 1}</span>}
        </button>
      })}
    </div>
  </section>
}
