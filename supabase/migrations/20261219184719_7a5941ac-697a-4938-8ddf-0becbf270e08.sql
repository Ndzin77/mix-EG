CREATE INDEX IF NOT EXISTS orders_finance_period_idx ON public.orders(tenant_id, closed_at) WHERE status='paid';
CREATE INDEX IF NOT EXISTS expenses_finance_period_idx ON public.expenses(tenant_id, occurred_at);
CREATE INDEX IF NOT EXISTS cash_moves_finance_period_idx ON public.cash_moves(tenant_id, occurred_at);
CREATE INDEX IF NOT EXISTS order_payments_finance_idx ON public.order_payments(tenant_id, order_id);
CREATE INDEX IF NOT EXISTS order_items_finance_idx ON public.order_items(tenant_id, order_id);
CREATE OR REPLACE FUNCTION public.finance_summary(p_start timestamptz,p_end timestamptz) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
WITH paid AS (SELECT * FROM public.orders WHERE tenant_id=private.current_tenant_id() AND status='paid' AND closed_at>=p_start AND closed_at<p_end),
parts AS (SELECT p.order_id,p.method::text method,round(p.amount*100)::bigint cents FROM public.order_payments p JOIN paid o ON o.id=p.order_id WHERE p.tenant_id=private.current_tenant_id()
UNION ALL SELECT o.id,coalesce(o.payment_method::text,'other'),round((o.total-CASE WHEN o.payment_method_2 IS NOT NULL THEN least(o.amount_2,o.total) ELSE 0 END)*100)::bigint FROM paid o WHERE NOT EXISTS(SELECT 1 FROM public.order_payments p WHERE p.order_id=o.id AND p.tenant_id=private.current_tenant_id())
UNION ALL SELECT o.id,o.payment_method_2::text,round(least(o.amount_2,o.total)*100)::bigint FROM paid o WHERE o.payment_method_2 IS NOT NULL AND o.amount_2>0 AND NOT EXISTS(SELECT 1 FROM public.order_payments p WHERE p.order_id=o.id AND p.tenant_id=private.current_tenant_id())),
forms AS (SELECT method,sum(cents)/100.0 amount FROM parts GROUP BY method),
exp AS (SELECT * FROM public.expenses WHERE tenant_id=private.current_tenant_id() AND occurred_at>=p_start AND occurred_at<p_end),
items AS (SELECT i.product_name,coalesce(p.name,split_part(split_part(i.product_name,' — ',1),' · ',1)) name,sum(i.quantity) quantity,sum(round(i.subtotal*100))/100.0 subtotal FROM public.order_items i JOIN paid o ON o.id=i.order_id LEFT JOIN public.products p ON p.id=i.product_id AND p.tenant_id=i.tenant_id WHERE i.tenant_id=private.current_tenant_id() GROUP BY i.product_name,p.name),
flow AS (SELECT date_trunc('hour',closed_at) at,sum(round(total*100))/100.0 entrada,0::numeric saida,count(*) vendas FROM paid GROUP BY 1 UNION ALL SELECT date_trunc('hour',occurred_at),0,sum(round(amount*100))/100.0,0 FROM exp GROUP BY 1),
opens AS (SELECT fiado,count(*) count,sum(round(total*100))/100.0 total FROM public.orders WHERE tenant_id=private.current_tenant_id() AND status='open' GROUP BY fiado)
SELECT jsonb_build_object('entradas',coalesce((SELECT sum(cents)/100.0 FROM parts),0),'vendas',(SELECT count(*) FROM paid),'descontos',coalesce((SELECT sum(round(discount*100))/100.0 FROM paid),0),'formas',coalesce((SELECT jsonb_object_agg(method,amount) FROM forms),'{}'::jsonb),'saidas',coalesce((SELECT sum(round(amount*100))/100.0 FROM exp),0),'saidasDinheiro',coalesce((SELECT sum(round(amount*100))/100.0 FROM exp WHERE coalesce(origem::text,'cash')='cash'),0),'saidasPorCategoria',coalesce((SELECT jsonb_object_agg(category,amount) FROM (SELECT coalesce(category,'Outros') category,sum(round(amount*100))/100.0 amount FROM exp GROUP BY 1) c),'{}'::jsonb),'saidasPorOrigem',coalesce((SELECT jsonb_object_agg(origem,amount) FROM (SELECT coalesce(origem::text,'cash') origem,sum(round(amount*100))/100.0 amount FROM exp GROUP BY 1) c),'{}'::jsonb),'timeline',coalesce((SELECT jsonb_agg(flow ORDER BY at) FROM flow),'[]'::jsonb),'items',coalesce((SELECT jsonb_agg(items) FROM items),'[]'::jsonb),'abertas',coalesce((SELECT count FROM opens WHERE NOT fiado),0),'totalAberto',coalesce((SELECT total FROM opens WHERE NOT fiado),0),'fiadosAbertos',coalesce((SELECT count FROM opens WHERE fiado),0),'totalFiadoAberto',coalesce((SELECT total FROM opens WHERE fiado),0));
$$;
REVOKE ALL ON FUNCTION public.finance_summary(timestamptz,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.finance_summary(timestamptz,timestamptz) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.cash_balance(p_before timestamptz) RETURNS numeric LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
WITH paid AS (SELECT * FROM public.orders WHERE tenant_id=private.current_tenant_id() AND status='paid' AND closed_at<p_before),
cash AS (SELECT coalesce(sum(round(p.amount*100)),0) cents FROM public.order_payments p JOIN paid o ON o.id=p.order_id WHERE p.tenant_id=private.current_tenant_id() AND p.method='cash'),
legacy AS (SELECT coalesce(sum(round((CASE WHEN payment_method='cash' THEN total-CASE WHEN payment_method_2 IS NOT NULL THEN least(amount_2,total) ELSE 0 END ELSE 0 END + CASE WHEN payment_method_2='cash' THEN least(amount_2,total) ELSE 0 END)*100)),0) cents FROM paid o WHERE NOT EXISTS(SELECT 1 FROM public.order_payments p WHERE p.order_id=o.id AND p.tenant_id=private.current_tenant_id()))
SELECT ((SELECT cents FROM cash)+(SELECT cents FROM legacy)-coalesce((SELECT sum(round(amount*100)) FROM public.expenses WHERE tenant_id=private.current_tenant_id() AND occurred_at<p_before AND coalesce(origem::text,'cash')='cash'),0)+coalesce((SELECT sum(CASE WHEN kind='saida' THEN -round(amount*100) ELSE round(amount*100) END) FROM public.cash_moves WHERE tenant_id=private.current_tenant_id() AND occurred_at<p_before),0))/100.0;
$$;
REVOKE ALL ON FUNCTION public.cash_balance(timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.cash_balance(timestamptz) TO authenticated,service_role;
CREATE TABLE public.cash_closings(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id uuid NOT NULL REFERENCES public.tenants(id),created_by uuid NOT NULL,period_start timestamptz NOT NULL,period_end timestamptz NOT NULL,cutoff_at timestamptz NOT NULL,counted numeric(14,2) NOT NULL,expected numeric(14,2) NOT NULL,difference numeric(14,2) NOT NULL,note text,client_op_id uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE(tenant_id,client_op_id));
GRANT SELECT,INSERT ON public.cash_closings TO authenticated;
GRANT ALL ON public.cash_closings TO service_role;
ALTER TABLE public.cash_closings ENABLE ROW LEVEL SECURITY;
CREATE POLICY cash_closings_read ON public.cash_closings FOR SELECT TO authenticated USING(tenant_id=private.current_tenant_id());
CREATE POLICY cash_closings_create ON public.cash_closings FOR INSERT TO authenticated WITH CHECK(tenant_id=private.current_tenant_id() AND created_by=auth.uid());
CREATE INDEX cash_closings_tenant_period_idx ON public.cash_closings(tenant_id,period_start,created_at);
CREATE OR REPLACE FUNCTION public.prepare_cash_closing() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$ BEGIN
IF NEW.counted<0 OR NEW.counted>999999999999.99 OR NEW.period_end<=NEW.period_start OR NEW.period_start>now() OR char_length(coalesce(NEW.note,''))>500 THEN RAISE EXCEPTION 'Conferência inválida'; END IF;
NEW.cutoff_at:=least(NEW.period_end,statement_timestamp()); NEW.expected:=public.cash_balance(NEW.cutoff_at); NEW.difference:=round(NEW.counted-NEW.expected,2); NEW.created_at:=statement_timestamp(); NEW.updated_at:=NEW.created_at; RETURN NEW; END $$;
CREATE TRIGGER cash_closing_prepare BEFORE INSERT ON public.cash_closings FOR EACH ROW EXECUTE FUNCTION public.prepare_cash_closing();
CREATE TRIGGER cash_closings_updated_at BEFORE UPDATE ON public.cash_closings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();