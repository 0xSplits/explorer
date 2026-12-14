import React from 'react'

import { ImageResponse } from 'next/og'

import { SITE_URL } from '~/config'
import { OG_IMAGE_SIZE } from '~/utils/metadata'

// Throws if the fonts are not found, or if the image generation fails
export async function generateImage(
  children: React.ReactElement,
): Promise<ImageResponse> {
  return new ImageResponse(children, {
    ...OG_IMAGE_SIZE,
    fonts: [
      {
        name: 'InterRegular',
        data: await fetch(
          new URL('../../../public/fonts/Inter-Regular.ttf', import.meta.url),
        ).then((res) => res.arrayBuffer()),
        style: 'normal',
        weight: 500,
      },
      {
        name: 'InterMedium',
        data: await fetch(
          new URL('../../../public/fonts/Inter-Medium.ttf', import.meta.url),
        ).then((res) => res.arrayBuffer()),
        style: 'normal',
        weight: 400,
      },
    ],
  })
}

export function Background({
  children,
}: {
  children: React.ReactElement
}): React.ReactElement {
  return (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        height: '100vh',
        color: '#ffffff',
        backgroundColor: '#0F172A',
      }}
    >
      {children}
    </div>
  )
}

export function Basic({ title }: { title: string }): React.ReactElement {
  return (
    <Background>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          textAlign: 'center',
          width: '100%',
          height: '100%',
          fontFamily: 'InterRegular',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <img
            src={`${SITE_URL}/splits_wordmark_dark.svg`}
            alt="splits wordmark"
            width={320}
          />
          <div style={{ display: 'flex', marginTop: '6px' }}>
            <h1
              style={{
                fontSize: 72,
                marginLeft: 40,
                lineHeight: 100,
                color: '#94A3B8',
              }}
            >
              {title}
            </h1>
          </div>
        </div>
      </div>
    </Background>
  )
}

export function Account({
  type,
  name,
  subtitleValue,
  subtitleText,
  chainLogoUrl,
  color,
}: {
  type: string
  name: string
  subtitleValue: string | undefined
  subtitleText: string | undefined
  chainLogoUrl: string
  color: string
}): React.ReactElement {
  return (
    <Background>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '100%',
          fontFamily: 'InterMedium',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: '100%',
            height: '100%',
            paddingTop: 80,
            paddingBottom: 84,
            paddingRight: 88,
            paddingLeft: 88,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div
                style={{
                  display: 'flex',
                  alignSelf: 'flex-end',
                  fontSize: 56,
                  color: '#94A3B8',
                }}
              >
                {type}
              </div>
              <div
                style={{
                  display: 'flex',
                  borderRadius: '0.75rem',
                  backgroundColor: color,
                }}
              >
                <img
                  src={`${SITE_URL}/logo_dark.svg`}
                  alt="splits logo"
                  width={120}
                  height={120}
                />
              </div>
            </div>
            <h1
              style={{
                display: 'flex',
                marginTop: '2rem',
                fontSize: 64,
                lineHeight: '72px',
                width: '100%',
                maxHeight: '144px',
                overflow: 'hidden',
                wordBreak: 'break-all',
                textOverflow: 'ellipsis',
              }}
            >
              {name}
            </h1>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 56, fontWeight: 500 }}>
                {subtitleValue}
              </span>
              <span style={{ fontSize: 40, color: '#94A3B8' }}>
                {subtitleText}
              </span>
            </div>
            <img
              src={`${SITE_URL}/${chainLogoUrl}`}
              alt="chain logo"
              style={{
                alignSelf: 'flex-end',
              }}
              width={96}
              height={96}
            />
          </div>
        </div>
        <div
          style={{
            height: '24px',
            backgroundColor: color,
            position: 'absolute',
            bottom: '0',
            left: '0',
            width: '100%',
          }}
        />
      </div>
    </Background>
  )
}
