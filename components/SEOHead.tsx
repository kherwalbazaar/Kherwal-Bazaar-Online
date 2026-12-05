"use client"

import Head from "next/head"
import { generateStructuredData } from "@/lib/metadata"

interface SEOHeadProps {
  pageKey: string
  customStructuredData?: object
}

export default function SEOHead({ pageKey, customStructuredData }: SEOHeadProps) {
  const structuredData = customStructuredData ? JSON.stringify(customStructuredData) : generateStructuredData(pageKey)

  if (!structuredData) return null

  return (
    <Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
    </Head>
  )
}
