-- Migration: setup_recommendations_rls_policies
-- Created at: 1762131141

-- Políticas RLS para el Sistema de Recomendaciones
-- Configuración de acceso seguro

-- Políticas para user_profiles_recommendations
CREATE POLICY "Users can view own profile" ON user_profiles_recommendations 
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON user_profiles_recommendations 
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON user_profiles_recommendations 
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Políticas para collaborative_analysis
CREATE POLICY "Users can view own collaborative data" ON collaborative_analysis 
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own collaborative data" ON collaborative_analysis 
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own collaborative data" ON collaborative_analysis 
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Políticas para purchase_recommendations
CREATE POLICY "Users can view recommendations" ON purchase_recommendations 
  FOR SELECT USING (true);

CREATE POLICY "Users can update own recommendations" ON purchase_recommendations 
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Service role can manage recommendations" ON purchase_recommendations 
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- Políticas para opportunity_alerts
CREATE POLICY "Users can view alerts" ON opportunity_alerts 
  FOR SELECT USING (true);

CREATE POLICY "Service role can manage alerts" ON opportunity_alerts 
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- Políticas para algorithm_config
CREATE POLICY "Service role can manage algorithm config" ON algorithm_config 
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- Políticas para recommendation_analytics
CREATE POLICY "Users can view analytics" ON recommendation_analytics 
  FOR SELECT USING (true);

-- Políticas para supplier_analysis
CREATE POLICY "Users can view supplier analysis" ON supplier_analysis 
  FOR SELECT USING (true);

CREATE POLICY "Service role can manage supplier analysis" ON supplier_analysis 
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- Políticas para content_analysis
CREATE POLICY "Users can view content analysis" ON content_analysis 
  FOR SELECT USING (true);

CREATE POLICY "Service role can manage content analysis" ON content_analysis 
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- Políticas para demand_predictions
CREATE POLICY "Users can view predictions" ON demand_predictions 
  FOR SELECT USING (true);

CREATE POLICY "Service role can manage predictions" ON demand_predictions 
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- Crear función para mantener timestamps actualizados
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Aplicar triggers a las tablas principales
CREATE TRIGGER update_user_profiles_recommendations_updated_at 
  BEFORE UPDATE ON user_profiles_recommendations 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_collaborative_analysis_updated_at 
  BEFORE UPDATE ON collaborative_analysis 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_content_analysis_updated_at 
  BEFORE UPDATE ON content_analysis 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_purchase_recommendations_updated_at 
  BEFORE UPDATE ON purchase_recommendations 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_opportunity_alerts_updated_at 
  BEFORE UPDATE ON opportunity_alerts 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_supplier_analysis_updated_at 
  BEFORE UPDATE ON supplier_analysis 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_algorithm_config_updated_at 
  BEFORE UPDATE ON algorithm_config 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();;