import { allCoreContent, sortPosts } from '@/lib/content/core.mjs'
import ListLayout from '@/layouts/ListLayoutWithTags'
import { allBlogs } from 'contentlayer/generated'
import { tagKey, tagName } from '@/data/tags'
import { notFound } from 'next/navigation'

const POSTS_PER_PAGE = 5

/**
 * 静态导出（output: 'export'）要求动态路由在构建期枚举出全部组合。
 * 这里把所有 tag × 各自页码展开成参数，Vercel 与 Cloudflare Pages 都能用。
 */
export async function generateStaticParams() {
  const tagSet = new Set<string>()
  for (const post of allBlogs) {
    for (const t of post.tags || []) tagSet.add(tagKey(t))
  }

  return [...tagSet].flatMap((tag) => {
    const count = allBlogs.filter((post) =>
      (post.tags || []).map((t) => tagKey(t)).includes(tag)
    ).length
    const totalPages = Math.ceil(count / POSTS_PER_PAGE)
    return Array.from({ length: totalPages }, (_, i) => ({
      tag,
      page: String(i + 1),
    }))
  })
}

export default async function TagPage(props: { params: Promise<{ tag: string; page: string }> }) {
  const params = await props.params
  const tag = decodeURI(params.tag)
  const pageNumber = parseInt(params.page)
  const filteredPosts = allCoreContent(
    sortPosts(allBlogs.filter((post) => post.tags && post.tags.map((t) => tagKey(t)).includes(tag)))
  )
  const totalPages = Math.ceil(filteredPosts.length / POSTS_PER_PAGE)

  // Return 404 for invalid page numbers or empty pages
  if (pageNumber <= 0 || pageNumber > totalPages || isNaN(pageNumber)) {
    return notFound()
  }
  const initialDisplayPosts = filteredPosts.slice(
    POSTS_PER_PAGE * (pageNumber - 1),
    POSTS_PER_PAGE * pageNumber
  )
  const pagination = {
    currentPage: pageNumber,
    totalPages: totalPages,
  }

  return (
    <ListLayout
      posts={filteredPosts}
      initialDisplayPosts={initialDisplayPosts}
      pagination={pagination}
      variant="tag"
      tagSlug={tagName(tag)}
    />
  )
}
