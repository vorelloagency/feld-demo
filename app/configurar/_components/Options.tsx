import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { Choice } from "@/components/ui/Choice";
import { configure } from "@/content";
import {
  ACCESSORIES,
  GLASS_OPTIONS,
  MODELS,
  STAND_OPTIONS,
  getIncompatibilityReason,
  getModelById,
  type AccessoryId,
  type GlassId,
  type ModelId,
  type StandId,
} from "@/lib/domain/catalog";
import { formatNumber, formatSize, formatUsd } from "@/lib/domain/format";

const copy = configure.options;

/** Lo que suma cada opción, o cómo se llama no sumar nada. */
const getPriceNote = ({ id, priceUsd }: { id: string; priceUsd: number }) =>
  priceUsd > 0 ? copy.extra(formatUsd(priceUsd)) : copy.noCost(id);

/** Lo que se ajustó solo. El contenedor existe siempre: un lector de pantalla anuncia lo que aparece adentro. */
export function Messages({ items = [] }: { items?: readonly string[] }) {
  return (
    <div role="status">
      {items.map((item) => (
        <p key={item} className="mt-3 flex gap-2.5 font-medium">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          {item}
        </p>
      ))}
    </div>
  );
}

interface GroupProps {
  title: string;
  messages?: readonly string[];
  children: ReactNode;
}

function Group({ title, messages, children }: GroupProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-4">
        <h2 className="title text-title-3">{title}</h2>
      </legend>
      <div className="grid gap-2">{children}</div>
      <Messages items={messages} />
    </fieldset>
  );
}

interface GroupOptions<Id> {
  onChoose: (id: Id) => void;
  messages?: readonly string[];
}

export function ModelOptions({ selected, onChoose, messages }: GroupOptions<ModelId> & { selected: ModelId }) {
  const model = getModelById(selected);

  return (
    <div>
      <Group title={copy.model} messages={messages}>
        {MODELS.map(({ id, name, bestFor, basePriceUsd }) => (
          <Choice
            key={id}
            name="modelo"
            value={id}
            checked={id === selected}
            onChange={() => onChoose(id)}
            title={name}
            aside={formatUsd(basePriceUsd)}
          >
            {bestFor}
          </Choice>
        ))}
      </Group>
      <p className="mt-5">{model.notFor}</p>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-small">
        <Fact term={copy.facts.size}>{formatSize(model.widthCm, model.heightCm, model.depthCm)}</Fact>
        <Fact term={copy.facts.weight}>{`${formatNumber(model.weightKg)}\u00a0kg`}</Fact>
        <Fact term={copy.facts.resolution}>{model.resolution}</Fact>
        <Fact term={copy.facts.density}>{formatNumber(model.ppi)}</Fact>
      </dl>
    </div>
  );
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-soft">{term}</dt>
      <dd className="data">{children}</dd>
    </div>
  );
}

export function GlassOptions({ selected, onChoose }: GroupOptions<GlassId> & { selected: GlassId }) {
  return (
    <Group title={copy.glass}>
      {GLASS_OPTIONS.map((glass) => (
        <Choice
          key={glass.id}
          name="vidrio"
          value={glass.id}
          checked={glass.id === selected}
          onChange={() => onChoose(glass.id)}
          title={glass.shortLabel}
          aside={getPriceNote(glass)}
        >
          {glass.description} {glass.reflectance}.
        </Choice>
      ))}
    </Group>
  );
}

interface StandOptionsProps extends GroupOptions<StandId> {
  modelId: ModelId;
  selected: StandId;
}

export function StandOptions({ modelId, selected, onChoose }: StandOptionsProps) {
  return (
    <Group title={copy.stand}>
      {STAND_OPTIONS.map((stand) => {
        const reason = getIncompatibilityReason(modelId, "stand", stand.id);
        return (
          <Choice
            key={stand.id}
            name="soporte"
            value={stand.id}
            checked={stand.id === selected}
            disabled={reason !== null}
            onChange={() => onChoose(stand.id)}
            title={stand.name}
            aside={getPriceNote(stand)}
          >
            {reason ?? `${stand.description} ${copy.adjustments(stand.adjustments)}`}
          </Choice>
        );
      })}
    </Group>
  );
}

interface AccessoryOptionsProps extends GroupOptions<AccessoryId> {
  modelId: ModelId;
  selected: readonly AccessoryId[];
}

export function AccessoryOptions({ modelId, selected, onChoose, messages }: AccessoryOptionsProps) {
  return (
    <Group title={copy.accessories} messages={messages}>
      {ACCESSORIES.map((accessory) => {
        const reason = getIncompatibilityReason(modelId, "accessory", accessory.id);
        return (
          <Choice
            key={accessory.id}
            type="checkbox"
            name="accesorios"
            value={accessory.id}
            checked={selected.includes(accessory.id)}
            disabled={reason !== null}
            onChange={() => onChoose(accessory.id)}
            title={accessory.name}
            aside={getPriceNote(accessory)}
          >
            {reason ?? accessory.description}
          </Choice>
        );
      })}
    </Group>
  );
}
