import React from 'react'

import { ImageResponse } from 'next/og'

import { CHAIN_INFO, SupportedChainId } from '~/constants/chains'
import { BackendStatement } from '~/types'
import { OG_IMAGE_SIZE } from '~/utils/metadata'
import { CLIENT_ORIGIN } from '~/utils/requests'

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
            src={`${CLIENT_ORIGIN}/splits_wordmark_dark.svg`}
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

export function Statement({
  statement,
}: {
  statement: BackendStatement | undefined
}): React.ReactElement {
  return (
    <Background>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          textAlign: 'center',
          padding: '96px 96px 0px 96px',
          width: '100%',
          height: '100%',
          fontFamily: 'InterRegular',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <img
            src={`${CLIENT_ORIGIN}/splits_wordmark_dark.svg`}
            alt="splits wordmark"
            width={260}
          />
          <div style={{ display: 'flex', marginTop: '6px' }}>
            <h1
              style={{
                fontSize: 56,
                marginLeft: 24,
                color: '#94A3B8',
              }}
            >
              Statements
            </h1>
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignContent: 'flex-start',
            backgroundColor: 'white',
            borderRadius: '8px 8px 0px 0px',
            padding: '56px 48px 40px 48px',
            height: '384px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ color: '#6B7280', fontSize: 48 }}>
              Earnings statement
            </span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignSelf: 'flex-end',
                  flexDirection: 'row-reverse',
                }}
              >
                {statement?.chains
                  .slice(0, 3)
                  .reverse()
                  .map((chain, index) => {
                    const chainInfo = CHAIN_INFO[chain as SupportedChainId]
                    return (
                      <img
                        src={`${CLIENT_ORIGIN}/${chainInfo.logoUrl}`}
                        key={index}
                        style={{ marginRight: index === 0 ? 0 : -24 }}
                        alt="chain logo"
                        width={58}
                        height={58}
                      />
                    )
                  })}
              </div>
              {statement && statement.chains.length > 3 && (
                <div
                  style={{
                    display: 'flex',
                    marginLeft: 4,
                  }}
                >
                  <span style={{ color: '#6B7280', fontSize: 24 }}>
                    +{statement.chains.length - 3} more
                  </span>
                </div>
              )}
            </div>
          </div>

          <span
            style={{
              marginTop: 32,
              textAlign: 'left',
              color: 'black',
              fontFamily: 'InterMedium',
              fontSize: 56,
              maxHeight: '144px',
              overflow: 'hidden',
              wordBreak: 'break-all',
              textOverflow: 'ellipsis',
            }}
          >
            {statement ? statement.name : 'Statement not found'}
          </span>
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
                  src={`${CLIENT_ORIGIN}/logo_dark.svg`}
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
              src={`${CLIENT_ORIGIN}/${chainLogoUrl}`}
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
