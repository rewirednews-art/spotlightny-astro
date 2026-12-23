export interface Article {
  slug: string;
  category: string;
  kicker: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  isLead?: boolean;
  imageUrl?: string;
  contentHtml: string;
}

const FALLBACK_ARTICLES: Article[] = [
  {
    slug: "semiconductor-supply-chains-enter-regional-era",
    category: "Business",
    kicker: "Industrial policy",
    title: "The new geography of silicon",
    excerpt:
      "Subsidies and export controls are redrawing global chipmaking. Efficiency is giving way to resilience—at a steep price.",
    date: "Dec 21, 2026",
    readTime: "6 min read",
    isLead: true,
    contentHtml: `
      <p>For three decades, the semiconductor industry operated as the ultimate test case for hyper-globalisation. Design happened in California, lithography machines came from the Netherlands, and fabrication concentrated in East Asia.</p>
      <p>That model is now being deliberately dismantled. Governments from Washington to Tokyo are spending hundreds of billions of dollars to bring advanced fabrication closer to home.</p>
      <p>Yet duplicating complex supply chains carries hidden costs. Early fab builds in Western economies have faced acute shortages of specialised technicians, driving capital expenditure well above initial forecasts.</p>
    `
  },
  {
    slug: "central-banks-neutral-rate-puzzle",
    category: "Finance & economics",
    kicker: "Monetary policy",
    title: "Searching for the elusive neutral rate",
    excerpt:
      "After years of rapid tightening and cautious cuts, policymakers still disagree on where interest rates should settle.",
    date: "Dec 21, 2026",
    readTime: "4 min read",
    contentHtml: `
      <p>Central bankers spend much of their time chasing an invisible target: r-star, the theoretical interest rate that neither stimulates nor restricts economic growth.</p>
      <p>Higher structural fiscal deficits and heavy investment in energy infrastructure suggest the neutral rate may sit permanently higher than in the decade following the 2008 financial crisis.</p>
    `
  },
  {
    slug: "european-grid-bottlenecks",
    category: "Science & technology",
    kicker: "Energy transition",
    title: "Why clean power is waiting in line",
    excerpt:
      "Solar and wind capacity is surging, but ageing transmission networks are struggling to carry electrons to where they are needed.",
    date: "Dec 20, 2026",
    readTime: "5 min read",
    contentHtml: `
      <p>Permitting reform has accelerated the construction of renewable generation across northern Europe. Getting that electricity onto high-voltage lines remains another matter entirely.</p>
      <p>Grid operators face multi-year backlogs for transformers and subsea cables, creating negative wholesale power prices in windy regions even as industrial hubs pay steep premiums.</p>
    `
  },
  {
    slug: "sovereign-ai-infrastructure-race",
    category: "Leaders",
    kicker: "Artificial intelligence",
    title: "The false promise of sovereign AI",
    excerpt:
      "Mid-sized nations are rushing to build state-backed compute clusters. Most would do better focusing on adoption rather than foundation models.",
    date: "Dec 20, 2026",
    readTime: "4 min read",
    contentHtml: `
      <p>Every ambitious government now wants its own national large language model trained on domestic data and hosted on state-subsidised graphics processors.</p>
      <p>In practice, frontier model training is a scale game few treasuries can sustain. Public money yields far higher returns when directed toward regulatory clarity, energy capacity, and public-sector deployment.</p>
    `
  },
  {
    slug: "maritime-chokepoints-insurance-rates",
    category: "International",
    kicker: "Global trade",
    title: "Detours become the new normal for container shipping",
    excerpt:
      "Longer voyages around southern Africa have absorbed excess vessel capacity, keeping freight rates stubbornly elevated.",
    date: "Dec 19, 2026",
    readTime: "3 min read",
    contentHtml: `
      <p>What began as a temporary rerouting around maritime conflict zones has hardened into a structural shift in global liner schedules.</p>
      <p>Adding ten to fourteen days to Asia-Europe transit times has soaked up roughly 10% of global container capacity, insulating carriers from an expected glut of newly built ships.</p>
    `
  }
];

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>?/gm, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#8217;/g, "’")
    .replace(/&#8220;/g, "“")
    .replace(/&#8221;/g, "”")
    .trim();
}

function estimateReadTime(html: string): string {
  const words = stripHtml(html).split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 225));
  return `${minutes} min read`;
}

export async function fetchPosts(): Promise<Article[]> {
  const apiUrl = import.meta.env.WP_API_URL;

  if (!apiUrl) {
    return FALLBACK_ARTICLES;
  }

  try {
    const cleanBase = apiUrl.replace(/\/$/, "");
    const endpoint = cleanBase.includes("/wp-json")
      ? `${cleanBase}/posts?_embed&per_page=20&status=publish`
      : `${cleanBase}/wp-json/wp/v2/posts?_embed&per_page=20&status=publish`;

    const response = await fetch(endpoint);
    if (!response.ok) {
      throw new Error(`WordPress API error: ${response.status}`);
    }

    const wpPosts = await response.json();

    return wpPosts.map((post: any, index: number) => {
      const terms = post._embedded?.["wp:term"] || [];
      const categories = terms[0] || [];
      const tags = terms[1] || [];

      const primaryCategory = categories[0]?.name || "Briefing";
      const kicker = tags[0]?.name || primaryCategory;
      const featuredMedia = post._embedded?.["wp:featuredmedia"]?.[0]?.source_url;

      const formattedDate = new Date(post.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
      });

      return {
        slug: post.slug,
        category: primaryCategory,
        kicker,
        title: stripHtml(post.title?.rendered || "Untitled"),
        excerpt: stripHtml(post.excerpt?.rendered || ""),
        date: formattedDate,
        readTime: estimateReadTime(post.content?.rendered || ""),
        isLead: Boolean(post.sticky) || index === 0,
        imageUrl: featuredMedia || undefined,
        contentHtml: post.content?.rendered || ""
      };
    });
  } catch (error) {
    console.warn("Falling back to mock posts:", error);
    return FALLBACK_ARTICLES;
  }
}
