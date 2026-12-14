import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime'
import { DetectLabelsCommand, RekognitionClient } from '@aws-sdk/client-rekognition'
import type { Schema } from '../../data/resource'
import { PRODUCT_NAME_LIMIT, SUGGESTION_HINT_LIMIT } from '../../../src/lib/product-suggestion-limits'
import { decodeSuggestionPhoto, LABEL_CONFIDENCE, LABEL_LIMIT, parseProductSuggestion, PRODUCT_SYSTEM_PROMPT, selectProductLabels } from './suggestion'

const rekognition = new RekognitionClient({ maxAttempts: 1 })
const bedrock = new BedrockRuntimeClient({ maxAttempts: 1 })

export const handler: Schema['describeProduct']['functionHandler'] = async ({ arguments: args, identity }) => {
  if (!identity || !('sub' in identity) || typeof identity.sub !== 'string' || !identity.sub) {
    return { status: 'UNAVAILABLE' }
  }
  if (process.env.PRODUCT_SUGGESTIONS_ENABLED !== 'true' || !process.env.NOVA_MODEL_ID) {
    return { status: 'UNAVAILABLE' }
  }

  const photo = decodeSuggestionPhoto(args.image)
  const name = args.name?.trim() ?? ''
  const hint = args.hint?.trim() ?? ''
  if (!photo || name.length > PRODUCT_NAME_LIMIT || hint.length > SUGGESTION_HINT_LIMIT) {
    return { status: 'INVALID_INPUT' }
  }

  let stage = 'rekognition'
  try {
    const { Labels = [] } = await rekognition.send(new DetectLabelsCommand({
      Image: { Bytes: photo },
      Features: ['GENERAL_LABELS'],
      MaxLabels: LABEL_LIMIT,
      MinConfidence: LABEL_CONFIDENCE,
    }), { abortSignal: AbortSignal.timeout(5_000) })
    const labels = selectProductLabels(Labels)

    stage = 'bedrock'
    const response = await bedrock.send(new ConverseCommand({
      modelId: process.env.NOVA_MODEL_ID,
      system: [{ text: PRODUCT_SYSTEM_PROMPT }],
      messages: [{ role: 'user', content: [
        { image: { format: 'jpeg', source: { bytes: photo } } },
        { text: JSON.stringify({ name, hint, labels: labels.map(label => label.name) }) },
      ] }],
      inferenceConfig: { maxTokens: 256, temperature: 0 },
    }), { abortSignal: AbortSignal.timeout(10_000) })
    const text = (response.output?.message?.content ?? []).map(block => block.text ?? '').join('')
    const suggestion = response.stopReason === 'end_turn' ? parseProductSuggestion(text) : null
    return suggestion ?? { status: 'UNAVAILABLE' }
  } catch (error: unknown) {
    const code = error instanceof Error ? error.name : 'Error'
    if (stage === 'rekognition' && code === 'InvalidImageFormatException') return { status: 'INVALID_INPUT' }
    console.warn('describeProduct no disponible', { stage, code })
    return { status: 'UNAVAILABLE' }
  }
}
