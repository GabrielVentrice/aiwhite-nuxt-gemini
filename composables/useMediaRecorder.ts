import { ref, onUnmounted } from 'vue'

export type ConsultationMode = 'TELEMEDICINE' | 'IN_PERSON'

export const useMediaRecorder = () => {
    const mediaRecorder = ref<MediaRecorder | null>(null)
    const audioContext = ref<AudioContext | null>(null)
    const analyser = ref<AnalyserNode | null>(null)
    const chunks = ref<Blob[]>([])
    const streams = ref<MediaStream[]>([])
    const videoPreview = ref<HTMLVideoElement | null>(null)

    const stopAllTracks = () => {
        streams.value.forEach(stream => {
            stream.getTracks().forEach(track => track.stop())
        })
        streams.value = []
    }

    const blobToBase64 = (blob: Blob): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onloadend = () => {
                const base64String = reader.result as string
                if (!base64String) {
                    reject(new Error('Failed to convert blob to base64'))
                    return
                }
                resolve(base64String.split(',')[1])
            }
            reader.onerror = reject
            reader.readAsDataURL(blob)
        })
    }

    const startRecording = async (mode: ConsultationMode): Promise<void> => {
        chunks.value = []

        try {
            let displayStream: MediaStream | null = null
            let micStream: MediaStream | null = null
            let videoTrack: MediaStreamTrack | null = null

            if (mode === 'TELEMEDICINE') {
                // Telemedicine: screen sharing + microphone
                micStream = await navigator.mediaDevices.getUserMedia({ audio: true })
                displayStream = await navigator.mediaDevices.getDisplayMedia({
                    video: true,
                    audio: true
                })

                if (displayStream.getAudioTracks().length === 0) {
                    stopAllTracks()
                    throw new Error("Áudio da guia não detectado. Reinicie e marque 'Compartilhar áudio da guia'.")
                }

                const videoTracks = displayStream.getVideoTracks()
                videoTrack = videoTracks.length > 0 ? videoTracks[0] : null
                streams.value.push(micStream, displayStream)
            } else {
                // In-person: camera + microphone
                micStream = await navigator.mediaDevices.getUserMedia({
                    audio: true,
                    video: true
                })
                const videoTracks = micStream.getVideoTracks()
                videoTrack = videoTracks.length > 0 ? videoTracks[0] : null
                streams.value.push(micStream)
            }

            // Create audio context for mixing and visualization
            const audioCtx = new AudioContext()
            audioContext.value = audioCtx

            if (!micStream) {
                throw new Error('Failed to get microphone stream')
            }

            const micSource = audioCtx.createMediaStreamSource(micStream)
            const destination = audioCtx.createMediaStreamDestination()
            const analyserNode = audioCtx.createAnalyser()
            analyserNode.fftSize = 256

            micSource.connect(destination)
            micSource.connect(analyserNode)

            // Mix system audio if telemedicine
            if (mode === 'TELEMEDICINE' && displayStream) {
                const sysSource = audioCtx.createMediaStreamSource(displayStream)
                sysSource.connect(destination)
                sysSource.connect(analyserNode)

                // Stop recording if screen sharing is stopped
                displayStream.getVideoTracks()[0].onended = () => {
                    if (mediaRecorder.value && mediaRecorder.value.state === 'recording') {
                        stopRecording()
                    }
                }
            }

            analyser.value = analyserNode

            // Create combined stream
            const mixedAudioTrack = destination.stream.getAudioTracks()[0]
            const tracksToRecord: MediaStreamTrack[] = [mixedAudioTrack]
            if (videoTrack) tracksToRecord.push(videoTrack)

            const combinedStream = new MediaStream(tracksToRecord)

            // Set video preview if available
            if (videoPreview.value && videoTrack) {
                videoPreview.value.srcObject = new MediaStream([videoTrack])
            }

            // Create MediaRecorder
            const mimeType = 'video/webm; codecs=vp8,opus'
            const options = {
                mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : 'video/webm',
                videoBitsPerSecond: 150000
            }

            const recorder = new MediaRecorder(combinedStream, options)
            mediaRecorder.value = recorder

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.value.push(e.data)
            }

            recorder.start(1000)
        } catch (err: any) {
            console.error("Capture error:", err)

            let msg = err.message || "Falha ao iniciar captura."

            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || msg.includes("Permission denied")) {
                msg = "Acesso negado. É necessário permitir o uso do microfone e selecionar a tela/aba para compartilhamento."
            } else if (err.name === 'NotFoundError') {
                msg = "Dispositivo (microfone/câmera) não encontrado."
            }

            stopAllTracks()
            throw new Error(msg)
        }
    }

    const stopRecording = (): Promise<string> => {
        return new Promise((resolve, reject) => {
            if (!mediaRecorder.value || mediaRecorder.value.state !== 'recording') {
                reject(new Error('No active recording'))
                return
            }

            mediaRecorder.value.onstop = async () => {
                try {
                    const blob = new Blob(chunks.value, { type: 'video/webm' })
                    const base64Video = await blobToBase64(blob)

                    stopAllTracks()
                    if (audioContext.value) audioContext.value.suspend()

                    resolve(base64Video)
                } catch (error) {
                    reject(error)
                }
            }

            mediaRecorder.value.stop()
        })
    }

    const setVideoPreviewElement = (element: HTMLVideoElement) => {
        videoPreview.value = element
    }

    // Cleanup on unmount
    onUnmounted(() => {
        stopAllTracks()
        if (audioContext.value) audioContext.value.close()
    })

    return {
        analyser,
        startRecording,
        stopRecording,
        setVideoPreviewElement
    }
}
