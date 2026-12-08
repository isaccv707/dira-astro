import { useForm } from "react-hook-form";
import Modal from "./Modal";
import FormProvider from "../hk-form/FormProvider";
import RHFTextInput from "../hk-form/RHFTextInput";
import Button from "../buttons/Button";
import { yupResolver } from "@hookform/resolvers/yup";
import {
  ReviewSchema,
  type ReviewFormValues,
} from "../../../schemas/review-form/reviewFormSchema";
import { toast } from "react-toastify";
import { modalStore, closeModal } from "../../../stores/modalStore";
import { useStore } from "@nanostores/react";
import { useState } from "react";
import { createReview } from "../../../api/reviewsApi/reviewsApi";
import { getStoredBranchId } from "../../../stores/branchStore";

interface ModalReviewFromProps {
  id?: string;
  title?: string;
}

const ModalReviewFrom = ({
  id = "MODA_REVIEW_FROM",
  title = "Ingresa una reseña",
}: ModalReviewFromProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { isOpen, view } = useStore(modalStore);

  const methods = useForm<ReviewFormValues>({
    defaultValues: {
      fullName: "",
      comment: "",
      rating: 1,
      website: "",
    },
    resolver: yupResolver(ReviewSchema),
  });

  const { handleSubmit, reset, register } = methods;

  const onSubmit = async ({ fullName, comment, rating, website }: ReviewFormValues) => {
    const branchId = getStoredBranchId();
    if (!branchId) {
      toast.error("Elige una sucursal antes de dejar tu reseña.");
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = {
        fullName,
        comment,
        rating,
        branchId,
        ...(website ? { website } : {}),
      };
      await createReview(payload);
      toast.success("Reseña enviada con éxito");
      reset();
      closeModal();
    } catch (error) {
      setIsSubmitting(false);
      console.error("Error al enviar la reseña:", error);
      toast.error(error instanceof Error ? error.message : "Error al enviar la reseña");
    }
  };

  if (!isOpen || view !== id) return null;

  return (
    <Modal id={id} title={title} onClose={closeModal} open={isOpen}>
      <FormProvider methods={methods} onSubmit={handleSubmit(onSubmit)}>
        <RHFTextInput
          id="fullName"
          label="Nombre"
          name="fullName"
          placeholder="Ingresa tu nombre completo"
        />
        <RHFTextInput
          id="comment"
          label="Comentario"
          name="comment"
          placeholder="Comentario"
        />
        <RHFTextInput
          id="rating"
          type="number"
          label="Calificación"
          name="rating"
          placeholder="Ingrese calificación"
        />
        {/* Honeypot: off-screen and out of the tab order; people never fill it. */}
        <div aria-hidden="true" className="absolute -left-full h-px w-px overflow-hidden">
          <label htmlFor="review-website">No llenar este campo</label>
          <input id="review-website" type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
        </div>
        <div className="mt-3">
          <Button
            type="submit"
            disabled={isSubmitting}
            text={isSubmitting ? "Enviando..." : "Enviar Reseña"}
            variant={"primary"}
            size={"md"}
            width={"full"}
            align={"center"}
          />
        </div>
      </FormProvider>
    </Modal>
  );
};

export default ModalReviewFrom;
