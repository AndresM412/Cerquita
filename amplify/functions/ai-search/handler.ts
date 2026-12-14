import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime'
import type { Schema } from '../../data/resource'
import { interpretSearch } from './search'

const bedrock = new BedrockRuntimeClient({ maxAttempts: 1 })

export const handler: Schema['aiSearch']['functionHandler'] = async (event) => {
  return interpretSearch(event.arguments, async (systemPrompt, text) => {
    try {
      const response = await bedrock.send(new ConverseCommand({
        modelId: process.env.NOVA_MODEL_ID,
        system: [{ text: systemPrompt }],
        messages: [{ role: 'user', content: [{ text }] }],
        inferenceConfig: { maxTokens: 256, temperature: 0 },
        // Nova 2 Lite deja el razonamiento extendido apagado si no se solicita.
      }), { abortSignal: AbortSignal.timeout(10_000) })

      if (response.stopReason === 'max_tokens') throw new Error('Respuesta incompleta')
      return (response.output?.message?.content ?? [])
        .map((block) => 'text' in block ? block.text ?? '' : '')
        .join('')
    } catch (error: unknown) {
      // Solo el tipo del error: no registrar la consulta, las credenciales ni la respuesta.
      console.warn('aiSearch no disponible', { code: error instanceof Error ? error.name : 'Error' })
      throw error
    }
  })
}
