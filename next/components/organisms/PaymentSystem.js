import {
  Stack,
  VStack,
  Skeleton,
  Spinner,
  Text,
} from "@chakra-ui/react"
import { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import Button from "../atoms/Button";
import styles from "../../styles/paymentSystem.module.css";
import { useTranslation } from 'next-i18next';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_KEY_STRIPE)

const ErrorsShownByStripe = ["card_error", "validation_error"]

export function isClientSecret(value) {
  return typeof value === "string" && /^(pi|seti)_/.test(value)
}

async function getJson(url) {
  try {
    const res = await fetch(url, { method: "GET" })
    const body = await res.json()
    return res.ok ? body : null
  } catch (error) {
    console.error(error)
    return null
  }
}

const PaymentForm = ({ onSucess, onErro, clientSecret}) => {
  const { t } = useTranslation('user');
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const stripe = useStripe()
  const elements = useElements()

  const handlerSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setErrorMessage("")

    let data
    if (clientSecret.startsWith('seti_')) {
      const { error: submitError } = (await elements.submit()) || {}
      if (submitError) return setIsLoading(false)

      data = await stripe.confirmSetup({
        elements,
        clientSecret: clientSecret,
        redirect: 'if_required',
      })
      if (data?.setupIntent?.status === "succeeded") return onSucess()
    } else {
      data = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
      })
      if (data?.paymentIntent?.status === "succeeded") return onSucess()
    }

    if (data?.error?.code === "card_declined") return onErro()
    if (data?.error?.message && !ErrorsShownByStripe.includes(data.error.type)) {
      setErrorMessage(data.error.message)
    }
    setIsLoading(false)
  }

  return (
    <VStack
      spacing={0}
      flex={1}
      alignItems="start"
    >
      <form
        className={styles.content}
        onSubmit={handlerSubmit}
      >
        <PaymentElement
          className={styles.payment}
          options={{
            layout: "tabs",
            paymentMethodOrder: ["card", "boleto"],
            wallets: { link: "never" },
          }}
        />

        <Button
          width="100%"
          height="44px"
          justifyContent="center"
          type="submit"
          onClick={() => {}}
          pointerEvents={isLoading ? "none" : "default"}
        >
          {isLoading ? <Spinner /> : t('username.confirmPayment')}
        </Button>

        {errorMessage && (
          <Text role="alert" data-testid="payment-error" marginTop="12px" fontSize="14px" lineHeight="20px" color="#BF3434">
            {errorMessage}
          </Text>
        )}
      </form>
    </VStack>
  )
}

export default function PaymentSystem({
  userData,
  plan,
  coupon,
  onSucess,
  onErro,
  isLoading,
  onClientSecretReady,
  enableChatbotTrial = false,
  reactivation = null,
  onSetupError,
}) {
  const [clientSecret, setClientSecret] = useState("")

  useEffect(() => {
    if (clientSecret === null) onSucess(true)
  }, [clientSecret])

  const appearance = {
    theme: "stripe",
    variables: {
      fontFamily: 'Roboto, sans-serif',
      fontSizeBase: "16px",
      fontSizeSm: "16px",
      borderRadius: "14px",
      colorPrimary: "#2B8C4D",
      colorTextPlaceholder: "#464A51",
      colorDanger: "#BF3434",
      colorBackground: "#FFFFFF",
      colorText: "#252A32",
    },
    rules: {
      ".Input": {
        borderRadius: "8px",
        border: "2px solid #EEEEEE",
        backgroundColor: "#EEEEEE"
      },
      ".Input:hover": {
        backgroundColor:"#DEDFE0",
        borderColor: "#DEDFE0"
      },
      ".Input:focus": {
        backgroundColor: "#FFFFFF",
        border:"2px solid #0068C5",
        borderColor: "#0068C5",
        boxShadow: "none",
        outline: "none"
      },
      ".Input:focus:hover": {
        backgroundColor: "#FFFFFF",
        borderColor: "#0068C5",
      },
      ".Tab": {
        border: "2px solid #ececec",
        backgroundColor: "#FFF",
        boxShadow: "none"
      },
      ".Tab:focus": {
        boxShadow: "none"
      },
      ".Tab--selected": {
        boxShadow: "none"
      },
      ".Tab--selected:focus": {
        boxShadow: "none"
      }
    }
  }

  const options = {
    clientSecret,
    appearance,
    fonts: [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&display=swap' }],
  }

  const reactivateSubscription = async (id, coupon) => {
    const params = new URLSearchParams({
      p: btoa(reactivation.userId),
      t: btoa(reactivation.type),
      pr: btoa(reactivation.sendPrice ? id : ""),
      c: btoa(coupon || ""),
    })
    let result
    try {
      result = await fetch(`/api/stripe/reactivateSubscription?${params}`, { method: "GET" })
        .then(res => res.json())
    } catch (error) {
      console.error(error)
    }

    if (isClientSecret(result?.clientSecret)) {
      setClientSecret(result.clientSecret)
      onClientSecretReady?.({ isSetupIntent: true, isTrialStarted: false })
      return isLoading(false)
    }

    isLoading(false)
    if (result?.ok) return onSucess(false)
    return onSetupError?.(result?.error)
  }

  const customerCreatPost = async (id, coupon) => {
    if (reactivation) return reactivateSubscription(id, coupon)

    if (enableChatbotTrial) {
      const trial = await getJson(`/api/stripe/startChatbotTrial?p=${btoa(id)}`)

      if (trial?.started) {
        setClientSecret(null)
        onClientSecretReady?.({ isSetupIntent: false, isTrialStarted: true })
        return isLoading(false)
      }
    }

    const clientSecret = await getJson(`/api/stripe/createSubscription?p=${btoa(id)}&c=${btoa(coupon || "")}`)

    isLoading(false)
    if (!isClientSecret(clientSecret)) return onSetupError?.()

    setClientSecret(clientSecret)
    onClientSecretReady?.({
      isSetupIntent: clientSecret.startsWith("seti_"),
      isTrialStarted: false,
    })
  }

  useEffect(() => {
    setClientSecret("")
    isLoading(true)
    onClientSecretReady?.({ isSetupIntent: false, isLoading: true })
    if(plan) {
      customerCreatPost(plan, coupon)
    }
  }, [plan, coupon, enableChatbotTrial])

  const SkeletonBox = ({ type, ...props }) => {
    if(type === "text") return <Skeleton height="17px" borderRadius="12px" startColor="#F0F0F0" endColor="#F3F3F3" {...props}/>
    if(type === "box") return <Skeleton height="45px" marginBottom="12px !important"  borderRadius="12px" startColor="#F0F0F0" endColor="#F3F3F3" {...props}/>
    if(type === "smallBox") return <Skeleton height="48px" width="50%"  borderRadius="12px" startColor="#F0F0F0" endColor="#F3F3F3" {...props}/>
    if(type === "bnt") return <Skeleton height="40px" borderRadius="12px" startColor="#F0F0F0" endColor="#F3F3F3" {...props}/>
  }

  if(clientSecret === null) return null

  if(clientSecret === "") return (
    <Stack flex={1}>
      <Stack width="100%" flexDirection="row" spacing={0} gap="8px" marginBottom="16px !important">
        <Stack width="100%"  spacing={0} gap="8px">
          <SkeletonBox type="text"/>
          <SkeletonBox type="smallBox" width="100%"/>
        </Stack>
        <Stack width="100%" spacing={0} gap="8px">
          <SkeletonBox type="text"/>
          <SkeletonBox type="smallBox" width="100%"/>
        </Stack>
      </Stack>

      <SkeletonBox type="text"/>
      <SkeletonBox type="box"/>

      <Stack width="100%" flexDirection="row" spacing={0} gap="8px" marginBottom="16px !important">
        <Stack width="100%"  spacing={0} gap="8px">
          <SkeletonBox type="text"/>
          <SkeletonBox type="smallBox" width="100%"/>
        </Stack>
        <Stack width="100%" spacing={0} gap="8px">
          <SkeletonBox type="text"/>
          <SkeletonBox type="smallBox" width="100%"/>
        </Stack>
      </Stack>

      <SkeletonBox type="bnt"/>
    </Stack>
  )

  return (
    <Elements options={options} stripe={stripePromise}>
      <PaymentForm
        clientSecret={options.clientSecret}
        userData={userData}
        onSucess={onSucess}
        onErro={onErro}
      />
    </Elements>
  )
}
